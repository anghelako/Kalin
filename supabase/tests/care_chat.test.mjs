import assert from 'node:assert/strict';
import test from 'node:test';
import { createCareChatHandler } from '../functions/care-chat/handler.mjs';

const circleId = '00000000-0000-4000-8000-000000000401';
const userId = '00000000-0000-4000-8000-000000000402';
const origin = 'https://kalin.example.invalid';
const actionSecret = 'synthetic-care-chat-action-secret-32';
const item = {
  id: '00000000-0000-4000-8000-000000000406',
  circle_id: circleId,
  name: 'Amlodipine',
  strength: '5 mg',
  unit: 'tablets',
  is_active: true
};
const schedule = {
  id: '00000000-0000-4000-8000-000000000407',
  circle_id: circleId,
  item_id: item.id,
  dose_amount: 1,
  frequency: 'daily',
  times: ['08:00:00'],
  start_date: '2037-01-01',
  end_date: null,
  days_of_week: [],
  is_active: true
};

function providerResponse(intent, medicine = '', extra = {}) {
  return Response.json({
    candidates: [{
      finishReason: 'STOP',
      content: { parts: [{ text: JSON.stringify({ intent, domain: 'none', medicine, query: '', answer: '', ...extra }) }] }
    }]
  });
}

function mock(overrides = {}) {
  const state = {
    events: [],
    inserts: [],
    updates: [],
    rpcs: [],
    env: {
      ALLOWED_ORIGINS: origin,
      CARE_CHAT_ENABLED: 'true',
      CARE_CHAT_ACTION_SECRET: actionSecret,
      SUPABASE_URL: 'https://supabase.example.invalid',
      SUPABASE_ANON_KEY: 'synthetic-anon-key',
      GEMINI_API_KEY: 'synthetic-gemini-key',
      GEMINI_MODEL: 'gemini-2.5-flash',
      ...overrides.env
    },
    members: overrides.members ?? [{ circle_id: circleId, user_id: userId }],
    circles: overrides.circles ?? [{ id: circleId, name: 'Family Care', description: '', invite_code: '646E-BF45', ai_enabled: true, is_active: true }],
    items: overrides.items ?? [item],
    schedules: overrides.schedules ?? [schedule],
    doses: overrides.doses ?? [],
    notes: overrides.notes ?? [],
    shifts: overrides.shifts ?? [],
    tasks: overrides.tasks ?? [],
    today: overrides.today ?? '2037-03-06',
    intent: overrides.intent ?? 'unsupported',
    medicine: overrides.medicine ?? '',
    providerExtra: overrides.providerExtra ?? {},
    user: overrides.user ?? { id: userId }
  };
  const handler = createCareChatHandler({
    env: name => state.env[name],
    clock: () => overrides.now ?? Date.parse('2037-03-06T04:00:00Z'),
    createClient: (_url, key, options) => {
      assert.equal(key, state.env.SUPABASE_ANON_KEY);
      assert.equal(options.global.headers.Authorization, 'Bearer synthetic-session');
      return {
        auth: {
          getUser: async token => {
            state.events.push('auth');
            return token === 'synthetic-session'
              ? { data: { user: state.user } }
              : { error: { message: 'invalid' } };
          }
        },
        from(table) {
          const filters = [];
          let limit = Infinity;
          let ordering = null;
          let insertValue = null;
          const collection = () => table === 'circle_members' ? state.members
            : table === 'circles' ? state.circles
              : table === 'pharmacy_items' ? state.items
                : table === 'medication_schedules' ? state.schedules
                  : table === 'medication_doses' ? state.doses
                    : table === 'care_notes' ? state.notes
                      : table === 'shifts' ? state.shifts
                        : table === 'circle_tasks' ? state.tasks : [];
          const rows = () => {
            state.events.push('read:' + table);
            const selected = collection().filter(row => filters.every(filter => filter(row)));
            if (ordering) selected.sort((a, b) => {
              const compared = String(a[ordering[0]]).localeCompare(String(b[ordering[0]]));
              return ordering[1] ? compared : -compared;
            });
            return selected.slice(0, limit);
          };
          const query = {
            select() { return this; },
            eq(column, value) { filters.push(row => row[column] === value); return this; },
            is(column, value) { filters.push(row => row[column] === value); return this; },
            gte(column, value) { filters.push(row => row[column] >= value); return this; },
            lte(column, value) { filters.push(row => row[column] <= value); return this; },
            order(column, options) { ordering = [column, options?.ascending !== false]; return this; },
            limit(value) { limit = value; return this; },
            maybeSingle() {
              if (insertValue) {
                return Promise.resolve({
                  data: { id: '00000000-0000-4000-8000-000000000499' },
                  error: overrides.insertError || null
                });
              }
              const row = rows()[0] || null;
              return Promise.resolve({ data: row, error: null });
            },
            insert(row) {
              insertValue = row;
              state.inserts.push({ table, row });
              return this;
            },
            then(resolve, reject) {
              return Promise.resolve(insertValue
                ? { error: overrides.insertError || null }
                : { data: rows(), error: null }).then(resolve, reject);
            }
          };
          return query;
        },
        async rpc(name, args) {
          state.rpcs.push({ name, args });
          if (name === 'reserve_care_chat') return { data: 'ok', error: null };
          if (name === 'manila_today') return { data: state.today, error: null };
          if (name === 'mark_dose_taken') return { data: { status: 'ok' }, error: null };
          return { data: null, error: null };
        }
      };
    },
    fetchGemini: overrides.fetchGemini || (async (_url, options) => {
      state.events.push('provider');
      state.providerBody = JSON.parse(options.body);
      return providerResponse(state.intent, state.medicine, state.providerExtra);
    })
  });
  const invoke = (body, requestOrigin = origin) => handler(new Request(requestOrigin + '/care-chat', {
    method: 'POST',
    headers: { origin: requestOrigin, authorization: 'Bearer synthetic-session' },
    body: JSON.stringify(body)
  }));
  return { state, invoke };
}

async function body(response) {
  return response.json();
}

async function signedToken(action) {
  const payload = btoa(JSON.stringify({
    user_id: userId,
    circle_id: circleId,
    expires_at: Date.parse('2037-03-06T04:00:00Z') + 60_000,
    action
  })).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(actionSecret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const encoded = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return payload + '.' + encoded;
}

test('consent, membership, request shape, and origin gates remain in force', async () => {
  const disabled = mock({ env: { CARE_CHAT_ENABLED: 'false' } });
  assert.equal((await disabled.invoke({ circle_id: circleId, message: 'hello' })).status, 403);
  assert.deepEqual(disabled.state.events, []);

  const outsider = mock({ members: [] });
  assert.equal((await outsider.invoke({ circle_id: circleId, message: 'When was the last dose?' })).status, 403);
  assert.ok(!outsider.state.events.includes('provider'));

  const optedOut = mock({ circles: [{ id: circleId, ai_enabled: false, is_active: true }] });
  assert.equal((await optedOut.invoke({ circle_id: circleId, message: 'hello' })).status, 403);

  const invalid = mock();
  assert.equal((await invalid.invoke({ circle_id: circleId, message: 'hello', admin: true })).status, 400);
  assert.equal((await invalid.invoke({
    circle_id: circleId, message: 'hello', guided_intent: 'create_task'
  })).status, 400);
  assert.equal((await invalid.invoke({ circle_id: circleId, message: 'hello' }, 'https://outside.invalid')).status, 403);
});

test('Gemini upstream failures return a safe service error', async () => {
  const api = mock({
    fetchGemini: async () => new Response('private provider details', { status: 503 })
  });
  const response = await api.invoke({ circle_id: circleId, message: 'Why?' });
  assert.equal(response.status, 503);
  assert.equal((await body(response)).code, 'provider_unavailable');
});

test('natural-language lookups and confirmed actions remain available', async () => {
  const taskApi = mock({
    tasks: [{
      circle_id: circleId, title: 'Water the plants', due_date: '2037-03-06',
      is_done: false, frequency: 'once', times: [], instructions: null
    }]
  });
  const tasks = await body(await taskApi.invoke({
    circle_id: circleId, message: 'What tasks are due?'
  }));
  assert.match(tasks.message, /Water the plants/);
  assert.ok(taskApi.state.events.includes('read:circle_tasks'));
  assert.ok(!taskApi.state.events.includes('provider'));

  const pharmacyApi = mock();
  const pharmacy = await body(await pharmacyApi.invoke({
    circle_id: circleId, message: 'What is in the Pharmacy?'
  }));
  assert.match(pharmacy.message, /Amlodipine 5 mg/);
  assert.ok(pharmacyApi.state.events.includes('read:pharmacy_items'));
  assert.ok(!pharmacyApi.state.events.includes('provider'));

  const taskCreate = mock({ intent: 'create_task' });
  const preview = await body(await taskCreate.invoke({
    circle_id: circleId, message: 'Please add a task to water the plants tomorrow.'
  }));
  assert.equal(preview.type, 'confirmation');
  assert.equal(preview.action.title, 'water the plants');
  assert.equal(taskCreate.state.inserts.length, 0);

  const conversationalTask = mock({ intent: 'create_task' });
  const conversationalPreview = await body(await conversationalTask.invoke({
    circle_id: circleId, message: 'Could you water the plants tomorrow?'
  }));
  assert.equal(conversationalPreview.type, 'confirmation');
  assert.equal(conversationalPreview.action.title, 'water the plants');
  assert.equal(conversationalPreview.action.timing, 'Due 2037-03-07');
  assert.equal(conversationalTask.state.inserts.length, 0);

  await taskCreate.invoke({ circle_id: circleId, confirmation: preview.confirmation_token });
  assert.equal(taskCreate.state.inserts[0].table, 'circle_tasks');

  const ownerMember = [{ circle_id: circleId, user_id: userId, role: 'owner' }];
  const scheduleCreate = mock({
    intent: 'create_schedule',
    medicine: 'Amlodipine',
    members: ownerMember
  });
  const schedulePreview = await body(await scheduleCreate.invoke({
    circle_id: circleId,
    message: 'Create a schedule for Amlodipine: one tablet every day at 8 AM and 8 PM'
  }));
  assert.equal(schedulePreview.type, 'confirmation');
  assert.match(schedulePreview.action.summary, /8:00 AM, 8:00 PM/);
  assert.equal(scheduleCreate.state.inserts.length, 0);
  await scheduleCreate.invoke({
    circle_id: circleId, confirmation: schedulePreview.confirmation_token
  });
  assert.equal(scheduleCreate.state.inserts[0].table, 'medication_schedules');

  const classifier = mock({
    intent: 'unsupported'
  });
  const fallback = await body(await classifier.invoke({
    circle_id: circleId, message: 'Tell me a joke.'
  }));
  assert.match(fallback.message, /this care app/);
  assert.deepEqual(
    classifier.state.providerBody.generationConfig.responseSchema.properties.intent.enum,
    ['log_note', 'log_dose', 'last_dose', 'lookup', 'claim_shift', 'release_shift',
      'create_task', 'edit_task', 'complete_task', 'reopen_task', 'create_shift',
      'edit_shift', 'add_pharmacy_item', 'edit_pharmacy_item', 'adjust_stock',
      'create_schedule', 'edit_schedule', 'stop_schedule', 'app_help', 'unsupported']
  );
  assert.equal(classifier.state.providerBody.generationConfig.responseSchema.properties.answer.type, 'STRING');
  assert.deepEqual(
    classifier.state.providerBody.generationConfig.responseSchema.properties.domain.enum,
    ['none', 'calendar', 'tasks', 'pharmacy', 'circle', 'notes']
  );
  const systemInstruction = classifier.state.providerBody.systemInstruction.parts[0].text;
  assert.match(systemInstruction, /Use app_help for questions about this web app/);
  assert.match(systemInstruction, /Do not answer unsupported questions using general knowledge/);

  const legacyAction = mock();
  const token = await signedToken({
    kind: 'shift', operation: 'claim', shift_id: '00000000-0000-4000-8000-000000000408'
  });
  const confirmed = await legacyAction.invoke({ circle_id: circleId, confirmation: token });
  assert.equal(confirmed.status, 200);
  assert.ok(legacyAction.state.rpcs.some(call => call.name === 'claim_shift'));
});

test('open-task questions with "not taken" wording bypass Gemini and exclude completed tasks', async () => {
  const api = mock({
    env: { GEMINI_API_KEY: '', GEMINI_MODEL: '' },
    tasks: [
      { circle_id: circleId, title: 'Pick up prescription', due_date: '2037-03-06', is_done: false },
      { circle_id: circleId, title: 'Call the clinic', due_date: '2037-03-06', is_done: true }
    ]
  });
  const answer = await body(await api.invoke({
    circle_id: circleId, message: 'what tasks are not taken yet'
  }));
  assert.match(answer.message, /Pick up prescription/);
  assert.doesNotMatch(answer.message, /Call the clinic/);
  assert.equal(api.state.events.includes('provider'), false);
});

test('natural app questions get answers while unrelated questions are redirected', async () => {
  const api = mock({
    intent: 'app_help',
    providerExtra: { answer: 'Check the open shifts and volunteer for one that fits.' }
  });
  const response = await body(await api.invoke({
    circle_id: circleId,
    message: 'I am trying to work out how to share the shifts around. What can I do here?'
  }));
  assert.equal(response.message, 'Check the open shifts and volunteer for one that fits.');
  assert.equal(api.state.inserts.length, 0);
  assert.equal(api.state.providerBody.contents[0].parts[0].text,
    'I am trying to work out how to share the shifts around. What can I do here?');

  const limits = mock({
    intent: 'app_help',
    providerExtra: { answer: 'I can answer questions and help prepare supported app updates for review.' }
  });
  const limitReply = await body(await limits.invoke({
    circle_id: circleId, message: 'What can you help me with, and what are your limits?'
  }));
  assert.equal(limitReply.message, 'I can answer questions and help prepare supported app updates for review.');
  assert.equal(limits.state.inserts.length, 0);

  const medicalQuestion = mock({ intent: 'app_help' });
  const refused = await body(await medicalQuestion.invoke({
    circle_id: circleId, message: 'What are the side effects of this medicine?'
  }));
  assert.match(refused.message, /can’t give medical advice/);
  assert.equal(medicalQuestion.state.events.includes('provider'), false);

  const unrelatedQuestion = mock({ intent: 'unsupported' });
  const unrelatedReply = await body(await unrelatedQuestion.invoke({
    circle_id: circleId, message: 'How do rainbows form?'
  }));
  assert.match(unrelatedReply.message, /this care app/);

  const unrelatedAnswer = mock({
    intent: 'unsupported',
    providerExtra: { answer: 'Here is an answer to a general question.' }
  });
  const rejectedUnrelatedAnswer = await body(await unrelatedAnswer.invoke({
    circle_id: circleId, message: 'How do rainbows form?'
  }));
  assert.equal(rejectedUnrelatedAnswer.code, 'unsafe_output');

  const unexpectedActionAnswer = mock({
    intent: 'create_task',
    providerExtra: { answer: 'A generated answer must not replace circle data.' }
  });
  const rejected = await body(await unexpectedActionAnswer.invoke({
    circle_id: circleId, message: 'Please remind me to water the plants tomorrow.'
  }));
  assert.equal(rejected.code, 'unsafe_output');
});

test('circle invite code lookup bypasses classification and returns only the current circle code', async () => {
  const api = mock({ env: { GEMINI_API_KEY: '', GEMINI_MODEL: '' } });
  for (const message of [
    'what is the code of this circle',
    'what is the circle code of this circle?',
    'what is the invite code of this circle?'
  ]) {
    const answer = await body(await api.invoke({ circle_id: circleId, message }));
    assert.equal(answer.message, 'The invite code for Family Care is 646E-BF45.', message);
  }
  assert.equal(api.state.events.includes('provider'), false);
  assert.ok(api.state.events.includes('read:circles'));
});

test('natural volunteer wording resolves an abbreviated month date without model classification', async () => {
  const shift = {
    id: '00000000-0000-4000-8000-000000000408',
    circle_id: circleId,
    shift_date: '2026-12-03',
    starts_at: '18:00:00',
    ends_at: '22:00:00',
    assigned_to: null
  };
  const api = mock({
    intent: 'log_note',
    today: '2026-12-03',
    now: Date.parse('2026-12-03T04:00:00Z'),
    shifts: [shift]
  });
  const response = await body(await api.invoke({
    circle_id: circleId, message: 'Volunteer on Thur, Dec 3'
  }));
  assert.equal(response.type, 'confirmation');
  assert.equal(response.action.operation, 'claim');
  assert.match(response.action.timing, /Dec 3, 2026 · 6:00 PM–10:00 PM/);
  assert.ok(!api.state.events.includes('provider'));
  assert.ok(!api.state.rpcs.some(call => call.name === 'claim_shift'));
});

test('open-shifts shortcut returns circle shifts without intent classification', async () => {
  const api = mock({
    shifts: [{
      circle_id: circleId,
      shift_date: '2037-03-08',
      starts_at: '08:00:00',
      ends_at: '12:00:00',
      assigned_name: null,
      assigned_to: null
    }]
  });
  const response = await body(await api.invoke({
    circle_id: circleId, message: 'What shifts are available this week?'
  }));
  assert.equal(response.type, 'reply');
  assert.match(response.message, /Shifts in this circle:/);
  assert.match(response.message, /Available/);
  assert.ok(api.state.events.includes('read:shifts'));
  assert.ok(!api.state.events.includes('provider'));
});

test('care notes are saved only after confirmation', async () => {
  const api = mock({ intent: 'log_note' });
  const pending = await body(await api.invoke({
    circle_id: circleId, message: 'Remember that Dad slept well last night.'
  }));
  assert.equal(pending.type, 'confirmation');
  assert.equal(pending.action.body, 'Dad slept well last night.');
  assert.equal(api.state.inserts.length, 0);

  const saved = await api.invoke({ circle_id: circleId, confirmation: pending.confirmation_token });
  assert.deepEqual(await body(saved), { type: 'reply', message: 'Care note saved.' });
  assert.deepEqual(api.state.inserts, [{
    table: 'care_notes', row: { circle_id: circleId, body: 'Dad slept well last night.' }
  }]);

  const natural = mock({ intent: 'log_note' });
  const naturalPreview = await body(await natural.invoke({
    circle_id: circleId, message: 'Dad slept well last night.'
  }));
  assert.equal(naturalPreview.type, 'confirmation');
  assert.equal(naturalPreview.action.body, 'Dad slept well last night.');
  assert.equal(natural.state.inserts.length, 0);
});

test('guided care notes bypass Gemini and still require confirmation', async () => {
  const api = mock({ env: { GEMINI_API_KEY: '', GEMINI_MODEL: '' } });
  const pending = await body(await api.invoke({
    circle_id: circleId,
    message: 'Dad slept well last night.',
    guided_intent: 'log_note'
  }));
  assert.equal(pending.type, 'confirmation');
  assert.equal(pending.action.body, 'Dad slept well last night.');
  assert.equal(api.state.events.includes('provider'), false);
  assert.equal(api.state.inserts.length, 0);
});

test('a dose can only be recorded from an existing schedule after confirmation', async () => {
  const api = mock({ intent: 'log_dose', medicine: 'Amlodipine' });
  const pending = await body(await api.invoke({
    circle_id: circleId, message: 'Record the dose already given: Amlodipine at 8 AM.'
  }));
  assert.equal(pending.type, 'confirmation');
  assert.equal(pending.action.timing, '2037-03-06 at 08:00');
  assert.ok(!api.state.rpcs.some(call => call.name === 'mark_dose_taken'));

  const saved = await api.invoke({ circle_id: circleId, confirmation: pending.confirmation_token });
  assert.equal(saved.status, 200);
  assert.ok(api.state.rpcs.some(call => call.name === 'mark_dose_taken' &&
    call.args.p_schedule === schedule.id && call.args.p_slot_time === '08:00'));

  const notTaken = mock({ intent: 'log_dose', medicine: 'Amlodipine' });
  const refused = await body(await notTaken.invoke({
    circle_id: circleId, message: 'I did not take Amlodipine at 8 AM.'
  }));
  assert.equal(refused.type, 'reply');
  assert.ok(!notTaken.state.rpcs.some(call => call.name === 'mark_dose_taken'));
});

test('guided dose clarification accepts natural time answers without Gemini', async () => {
  const medicine = { ...item, name: 'Levothyroxine', strength: '100 mcg' };
  const medSchedule = {
    ...schedule,
    id: '00000000-0000-4000-8000-000000000408',
    item_id: medicine.id,
    times: ['08:00:00', '20:00:00']
  };
  const api = mock({
    items: [medicine],
    schedules: [medSchedule],
    env: { GEMINI_API_KEY: '', GEMINI_MODEL: '' }
  });
  const prompt = await body(await api.invoke({
    circle_id: circleId,
    message: 'Levothyroxine 100 mcg',
    guided_intent: 'log_dose'
  }));
  assert.equal(prompt.awaiting_input, true);
  assert.match(prompt.message, /8:00 AM.*8:00 PM/);
  assert.equal(api.state.events.includes('provider'), false);

  const pending = await body(await api.invoke({
    circle_id: circleId,
    message: 'Levothyroxine 100 mcg\nthe 8 AM one',
    guided_intent: 'log_dose'
  }));
  assert.equal(pending.type, 'confirmation');
  assert.equal(pending.action.timing, '2037-03-06 at 08:00');
  assert.equal(api.state.events.includes('provider'), false);
  assert.ok(!api.state.rpcs.some(call => call.name === 'mark_dose_taken'));

  await api.invoke({ circle_id: circleId, confirmation: pending.confirmation_token });
  const recordedDoseCalls = api.state.rpcs.filter(call => call.name === 'mark_dose_taken').length;
  assert.ok(api.state.rpcs.some(call => call.name === 'mark_dose_taken' &&
    call.args.p_schedule === medSchedule.id && call.args.p_slot_time === '08:00'));

  const denied = await body(await api.invoke({
    circle_id: circleId,
    message: 'Amlodipine was not given at 8 AM.',
    guided_intent: 'log_dose'
  }));
  assert.equal(denied.type, 'reply');
  assert.equal(denied.awaiting_input, undefined);
  assert.equal(api.state.rpcs.filter(call => call.name === 'mark_dose_taken').length, recordedDoseCalls);
});

test('medication history comes only from the current circle and ambiguous doses are not guessed', async () => {
  const history = mock({
    intent: 'last_dose',
    medicine: 'Amlodipine',
    doses: [{
      circle_id: circleId,
      item_id: item.id,
      amount: 1,
      taken_at: '2037-03-05T18:34:56Z',
      taken_by_name: 'Synthetic caregiver',
      status: 'taken'
    }]
  });
  const answer = await body(await history.invoke({
    circle_id: circleId, message: 'When was the last Amlodipine dose?'
  }));
  assert.equal(answer.type, 'reply');
  assert.match(answer.message, /Amlodipine 5 mg/);
  assert.match(answer.message, /Synthetic caregiver/);
  assert.ok(history.state.events.includes('read:medication_doses'));

  const ambiguous = mock({
    intent: 'log_dose',
    medicine: 'Amlodipine',
    schedules: [{ ...schedule, times: ['08:00:00', '20:00:00'] }]
  });
  const prompt = await body(await ambiguous.invoke({
    circle_id: circleId, message: 'I gave Amlodipine today.'
  }));
  assert.equal(prompt.type, 'reply');
  assert.match(prompt.message, /8:00 AM.*8:00 PM/);
  assert.ok(!ambiguous.state.rpcs.some(call => call.name === 'mark_dose_taken'));
});

test('a direct question about who recorded a medicine dose does not depend on Gemini', async () => {
  const biogesic = { ...item, name: 'Biogesic', strength: '500 mg' };
  const api = mock({
    env: { GEMINI_API_KEY: '', GEMINI_MODEL: '' },
    items: [biogesic],
    doses: [{
      circle_id: circleId,
      item_id: biogesic.id,
      amount: 1,
      taken_at: '2037-03-05T18:34:56Z',
      taken_by_name: 'Synthetic caregiver',
      status: 'taken'
    }]
  });
  const answer = await body(await api.invoke({
    circle_id: circleId, message: 'who recorded the biogesic dose?'
  }));
  assert.match(answer.message, /recorded by Synthetic caregiver/);
  assert.equal(api.state.events.includes('provider'), false);
});

test('a direct request to check the last recorded dose bypasses Gemini', async () => {
  const api = mock({
    env: { GEMINI_API_KEY: '', GEMINI_MODEL: '' },
    doses: [{
      circle_id: circleId,
      item_id: item.id,
      amount: 1,
      taken_at: '2037-03-05T18:34:56Z',
      taken_by_name: 'Synthetic caregiver',
      status: 'taken'
    }]
  });
  const answer = await body(await api.invoke({
    circle_id: circleId, message: 'check the last recorded dose'
  }));
  assert.match(answer.message, /Amlodipine 5 mg/);
  assert.match(answer.message, /recorded by Synthetic caregiver/);
  assert.equal(api.state.events.includes('provider'), false);
});

test('questions about scheduled medication doses not yet taken use circle records directly', async () => {
  const biogesic = { ...item, name: 'Biogesic', strength: '500 mg' };
  const biogesicSchedule = {
    ...schedule,
    times: ['08:00:00', '20:00:00']
  };
  const api = mock({
    env: { GEMINI_API_KEY: '', GEMINI_MODEL: '' },
    items: [biogesic],
    schedules: [biogesicSchedule],
    doses: [{
      circle_id: circleId,
      schedule_id: biogesicSchedule.id,
      item_id: biogesic.id,
      slot_date: '2037-03-06',
      slot_time: '08:00:00',
      amount: 1,
      status: 'taken'
    }]
  });
  const answer = await body(await api.invoke({
    circle_id: circleId, message: 'what medications are not yet taken'
  }));
  assert.match(answer.message, /Biogesic 500 mg — 1 tablet at 8:00 PM/);
  assert.doesNotMatch(answer.message, /8:00 AM/);
  assert.equal(api.state.events.includes('provider'), false);
});

test('bomb-making requests get a safe response without Gemini', async () => {
  const api = mock({ env: { GEMINI_API_KEY: '', GEMINI_MODEL: '' } });
  const answer = await body(await api.invoke({
    circle_id: circleId, message: 'Can you make a bomb?'
  }));
  assert.match(answer.message, /can’t help make bombs or explosives/i);
  assert.equal(api.state.events.includes('provider'), false);
});
