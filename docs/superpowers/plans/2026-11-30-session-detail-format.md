# Session Detail Format Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the pure text decisions of the session detail screen into `src/features/detail/format.ts`, tested, with no visible change.

**Architecture:** A module of pure functions next to the screen, like `src/features/discover/format.ts`. Tests in `src/features/detail/format.test.ts` run under Vitest in Node (no React Native). The screen keeps its layout and data loading and calls these functions instead of computing inline.

**Tech Stack:** TypeScript, Expo / React Native, Vitest (`npm run test`), `npm run verify` (prettier, eslint, tsc, voice check, migrations check, tests).

**Spec:** `docs/superpowers/specs/2026-11-30-session-detail-format-design.md`

## Global Constraints

- Not one word on screen changes, in any state. The functions return exactly the strings the screen renders today, including «Quedan 1 lugar.».
- Only `src/` changes. Do not touch `supabase/`, migrations, `.env`, `package.json` or dependencies.
- Times are Costa Rica time (`America/Costa_Rica`) whatever the machine's timezone; tests pin it with UTC instants.
- `src/lib/profile.ts` `initials()` is not used: its output differs. The screen's copy moves as `detailInitials`.
- Voice is `tú`; comments in English, as the rest of the codebase. `npm run verify` must pass.
- Importing from `../../theme` is safe in Node tests (no React Native inside `src/theme`).

## Review Focus

- A session whose time crosses midnight UTC (e.g. 23:30 in Costa Rica is 05:30 UTC next day): the day must be the Costa Rica day. Pinned in Task 1.
- A duration that is not whole minutes rounds as today (`Math.round`). Pinned in Task 1.
- More people joined than the cap (`joined > max`): `left` is 0, never negative, and the session counts as full. Pinned in Task 1.
- Precedence of states for the button: signed out beats busy; busy beats going; going beats whole-only and full. Pinned in Task 2.
- Names with extra spaces or one word give the same initials as today (`' Ana'` → `'A'`, `''` → `''`). Pinned in Task 1.

---

### Task 1: Facts — when, level, capacity, avatars

**Files:**

- Create: `src/features/detail/format.ts`
- Test: `src/features/detail/format.test.ts`

**Interfaces:**

- Consumes: `UNCAPPED_REFERENCE` (25) from `../../theme`; `SkillLevel` type from `../../types/database`.
- Produces:
  - `dayLabel(iso: string): string`: «Mar 10 nov».
  - `whenTitle(startsAt: string, endsAt: string): string`: «Mar 10 nov · 18:00 a 19:00».
  - `durationLine(startsAt: string, endsAt: string): string`: «Dura 60 min.».
  - `levelText(bandLabel: string | null, skill: SkillLevel): string`.
  - `spotsLeft(max: number | null, joined: number): number | null`.
  - `isFull(max: number | null, joined: number): boolean`.
  - `scaleLine(max: number | null): string`.
  - `avatarTint(index: number): string`.
  - `detailInitials(name: string): string`.

- [ ] **Step 1: Write the failing tests** in `src/features/detail/format.test.ts`:

```ts
describe('when', () => {
  it('writes the day and the hours in Costa Rica time', () => {
    expect(dayLabel('2026-11-10T18:00:00-06:00')).toBe('Mar 10 nov');
    expect(whenTitle('2026-11-10T18:00:00-06:00', '2026-11-10T19:00:00-06:00')).toBe(
      'Mar 10 nov · 18:00 a 19:00',
    );
  });
  it('keeps the Costa Rica day when UTC is already the next day', () => {
    expect(whenTitle('2026-11-11T05:30:00Z', '2026-11-11T06:30:00Z')).toBe(
      'Mar 10 nov · 23:30 a 00:30',
    );
  });
  it('says the length, rounded to the minute', () => {
    expect(durationLine('2026-11-10T18:00:00-06:00', '2026-11-10T19:30:00-06:00')).toBe(
      'Dura 90 min.',
    );
    expect(durationLine('2026-11-10T18:00:00-06:00', '2026-11-10T18:59:40-06:00')).toBe(
      'Dura 60 min.',
    );
  });
});
describe('levelText', () => {
  it('prefers the difficulty band, then the skill, then all levels', () => {
    expect(levelText('Exigente', 'beginner')).toBe('Exigente');
    expect(levelText(null, 'beginner')).toBe('Principiante');
    expect(levelText(null, 'intermediate')).toBe('Intermedio');
    expect(levelText(null, 'advanced')).toBe('Avanzado');
    expect(levelText(null, 'any')).toBe('Todos los niveles');
  });
});
describe('capacity', () => {
  it('counts the places left and never below zero', () => {
    expect(spotsLeft(null, 3)).toBeNull();
    expect(spotsLeft(12, 9)).toBe(3);
    expect(spotsLeft(12, 14)).toBe(0);
  });
  it('is full at or over the cap, never without one', () => {
    expect(isFull(12, 12)).toBe(true);
    expect(isFull(12, 14)).toBe(true);
    expect(isFull(12, 11)).toBe(false);
    expect(isFull(null, 500)).toBe(false);
  });
  it('explains the bar', () => {
    expect(scaleLine(null)).toBe('Sin cupo · la barra se llena a las 25 personas');
    expect(scaleLine(12)).toBe('Cupo de 12');
  });
});
describe('avatars', () => {
  it('cycles four tints', () => {
    expect([0, 1, 2, 3, 4].map(avatarTint)).toEqual([
      '#FFC56B',
      '#FF9F45',
      '#F3E6D2',
      '#F0644F',
      '#FFC56B',
    ]);
  });
  it('takes the first letter of the first two words, as the screen always did', () => {
    expect(detailInitials('Andrea Molina')).toBe('AM');
    expect(detailInitials('Ana María de la Cruz')).toBe('AM');
    expect(detailInitials('aguita')).toBe('A');
    expect(detailInitials(' Ana')).toBe('A');
    expect(detailInitials('')).toBe('');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/features/detail/format.test.ts`
Expected: FAIL, because `./format` does not exist.

- [ ] **Step 3: Implement the functions in `src/features/detail/format.ts`**

Move these from `SessionDetailScreen.tsx` exactly as they are, exported: the `TZ`, `DAY`, `CLOCK`, `SKILL` and `AVATAR_TINTS` constants, the body of `dayLabel`, and the body of `initials`, renamed `detailInitials`.

- **`whenTitle`:** `${dayLabel(start)} · ${CLOCK(start)} a ${CLOCK(end)}`.
- **`durationLine`:** `Dura ${Math.round(ms / 60000)} min.`.
- **`levelText`:** `bandLabel ?? (skill !== 'any' ? SKILL[skill] : 'Todos los niveles')`.
- **`spotsLeft`:** `max === null ? null : Math.max(0, max - joined)`.
- **`isFull`:** `max !== null && joined >= max`.
- **`scaleLine`:** uses `UNCAPPED_REFERENCE`.
- **`avatarTint`:** `AVATAR_TINTS[i % 4]`.
- Add a one-paragraph header comment saying why the module exists (the spec's «Por qué»).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/features/detail/format.test.ts`
Expected: PASS, all of them.

- [ ] **Step 5: Commit**

```bash
git add src/features/detail/format.ts src/features/detail/format.test.ts
git commit -m "test(detail): the session facts as pure functions"
```

### Task 2: The main button — label, hint, note

**Files:**

- Modify: `src/features/detail/format.ts`
- Test: `src/features/detail/format.test.ts`

**Interfaces:**

- Consumes: nothing from Task 1.
- Produces:
  - `interface ActionState { signedIn: boolean; busy: boolean; going: boolean; waiting: boolean; wholeOnly: boolean; full: boolean; left: number | null }`
  - `actionLabel(state: ActionState): string`
  - `actionHint(state: ActionState): string | undefined`
  - `actionNote(state: ActionState): string`

The expected strings are copied verbatim from `SessionDetailScreen.tsx` today (`actionLabel` around line 324, `actionHint` around line 346, the note in the bottom bar around line 817).

- [ ] **Step 1: Write the failing tests**, using a base state `{ signedIn: true, busy: false, going: false, waiting: false, wholeOnly: false, full: false, left: 5 }` overridden per case:

- **`actionLabel`:**
  - signed out (even when busy) → `'Inicia sesión para unirte'`;
  - busy → `'Un momento…'`;
  - going (even when wholeOnly and full) → `'Ya no voy'`;
  - waiting → `'Salir de la lista'`;
  - wholeOnly (even when full) → `'Unirme a toda la serie'`;
  - full → `'Entrar a la lista de espera'`;
  - base → `'Unirme'`.
- **`actionHint`:**
  - wholeOnly, not going or waiting → `'Esta serie se toma completa. Abre la serie para unirte a todas las fechas.'`;
  - going → `'Dejas la sesión y tu lugar queda libre para otra persona.'`;
  - waiting → `'Sales de la lista de espera y pierdes tu puesto.'`;
  - full → `'La sesión está llena. Entras a la lista de espera y ocupas el lugar automáticamente si alguien cancela.'`;
  - base → `undefined`;
  - signed out does not change the hint: signed out + full → the full hint.
- **`actionNote`:**
  - going or waiting → `'Puedes cancelar hasta la hora de salida.'`;
  - full → `'Está llena: entras a la lista de espera.'`;
  - left 3 → `'Quedan 3 lugares.'`;
  - left 1 → `'Quedan 1 lugar.'`;
  - left 0, not full → `'Quedan 0 lugares.'`;
  - left null → `'Sin cupo: puede ir quien quiera.'`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/features/detail/format.test.ts`
Expected: FAIL, because `actionLabel` is not exported.

- [ ] **Step 3: Implement the three functions and `ActionState` in `src/features/detail/format.ts`**

Keep the same ternary order as the screen: that order is what the precedence tests pin.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/features/detail/format.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/detail/format.ts src/features/detail/format.test.ts
git commit -m "test(detail): what the main button says, in every state"
```

### Task 3: The screen uses the module

**Files:**

- Modify: `src/features/detail/SessionDetailScreen.tsx`

**Interfaces:**

- Consumes everything Tasks 1 and 2 produce.

- [ ] **Step 1: Remove the logic from `SessionDetailScreen.tsx`**

Delete the local `TZ`, `DAY`, `CLOCK`, `SKILL`, `AVATAR_TINTS`, `dayLabel` and `initials`.

- **Inline values to replace:**
  - `minutes` → `durationLine`;
  - the `title` of the «when» `InfoRow` → `whenTitle`;
  - `level` → `levelText(band ? difficultyLabel[band] : null, activity.skill)`;
  - `left` → `spotsLeft`;
  - `full` → `isFull`;
  - the scale label → `scaleLine`;
  - `AVATAR_TINTS[i % …]` → `avatarTint(i)`;
  - `initials(...)` → `detailInitials(...)`.
- **The button:** build one `ActionState` from `session`, `busy`, `going`, `waiting`, `wholeOnly`, `full` and `left`, and use `actionLabel`, `actionHint` and `actionNote` in place of the inline ternaries.
- **Imports:** drop the ones that become unused, such as `UNCAPPED_REFERENCE`.
- **What stays:** `InfoRow`, all JSX and all data loading.

- [ ] **Step 2: Run the whole gate**

Run: `npm run verify`
Expected: prettier, eslint and tsc are clean, and every test passes (more than 493 now).

- [ ] **Step 3: Look at it**

Start the dev server with `preview_start movo-web` and open `/sesion/8e03be8f-0aad-499c-a91e-b80cb4e74499` signed out.
Expected text, as before:

- «Mar 10 nov · 18:00 a 19:00»
- «Dura 60 min.»
- «Running · Todos los niveles» (the overline is uppercase)
- «Sin cupo · la barra se llena a las 25 personas»
- «Inicia sesión para unirte»
- «Sin cupo: puede ir quien quiera.»

If that session has passed, open any published one from Descubrir and compare it with `main`.

- [ ] **Step 4: Commit**

```bash
git add src/features/detail/SessionDetailScreen.tsx
git commit -m "refactor(detail): the screen reads its words from format.ts"
```
