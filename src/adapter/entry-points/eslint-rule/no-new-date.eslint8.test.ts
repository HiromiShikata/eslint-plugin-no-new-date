import noNewDate from './no-new-date';

type LegacyLintMessage = {
  fatal?: boolean;
  ruleId: string | null;
  messageId?: string;
};

type LegacyLinter = {
  defineRule: (
    ruleId: string,
    rule: import('eslint').Rule.RuleModule,
  ) => void;
  verify: (
    code: string,
    config: {
      parserOptions: { ecmaVersion: number; sourceType: 'module' };
      rules: Record<string, 'error'>;
    },
  ) => LegacyLintMessage[];
};

declare const require: (moduleName: string) => {
  Linter: new () => LegacyLinter;
};

const eslintVersions: Array<{
  version: string;
  Linter: new () => LegacyLinter;
}> = [
  { version: '8.0.0', Linter: require('eslint-8-0-0').Linter },
  { version: '8.39.0', Linter: require('eslint-8-39-0').Linter },
];

const testCases = [
  {
    name: 'reports direct Date construction',
    code: 'const d = new Date();',
    messageIds: ['noNewDate'],
  },
  {
    name: 'allows a shadowed Date parameter',
    code: 'function t(Date){return new Date();}',
    messageIds: [],
  },
  {
    name: 'allows a shadowed Date binding',
    code: 'const Date = class {}; const d = new Date();',
    messageIds: [],
  },
  {
    name: 'reports globalThis Date construction',
    code: 'new globalThis.Date()',
    messageIds: ['noNewDate'],
  },
];

test.each(
  eslintVersions.flatMap(({ version, Linter }) =>
    testCases.map((testCase) => ({ version, Linter, ...testCase })),
  ),
)('$version $name', ({ Linter, code, messageIds }) => {
  const linter = new Linter();
  linter.defineRule('no-new-date', noNewDate);

  const messages = linter.verify(code, {
    parserOptions: { ecmaVersion: 2020, sourceType: 'module' },
    rules: { 'no-new-date': 'error' },
  });

  expect(messages.filter(({ fatal }) => fatal === true)).toEqual([]);
  expect(
    messages
      .filter(({ ruleId }) => ruleId === 'no-new-date')
      .map(({ messageId }) => messageId),
  ).toEqual(messageIds);
});
