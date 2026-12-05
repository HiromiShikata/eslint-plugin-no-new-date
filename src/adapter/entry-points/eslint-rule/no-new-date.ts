import { isDateConstructorName } from '../../../domain/usecases/NewDateCalleeNameCheckUseCase';
import { isGlobalDateMemberExpression } from '../../../domain/usecases/NewDateGlobalMemberExpressionCheckUseCase';

const isUserDefinedInScopeChain = (
  name: string,
  scope: import('eslint').Scope.Scope,
): boolean => {
  let currentScope: import('eslint').Scope.Scope | null = scope;
  while (currentScope !== null) {
    const variable = currentScope.variables.find((v) => v.name === name);
    if (variable !== undefined) {
      return variable.defs.length > 0;
    }
    currentScope = currentScope.upper;
  }
  return false;
};

const getScopeOfNode = (
  context: import('eslint').Rule.RuleContext,
  node: Parameters<import('eslint').SourceCode['getScope']>[0],
): import('eslint').Scope.Scope => {
  if ('sourceCode' in context) {
    const { sourceCode } = context;
    if (sourceCode !== undefined && typeof sourceCode.getScope === 'function') {
      return sourceCode.getScope(node);
    }
  }
  if ('getScope' in context && typeof context.getScope === 'function') {
    return context.getScope();
  }
  throw new Error('The ESLint rule context does not provide scope access.');
};

const noNewDate: import('eslint').Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow the use of new Date()',
      recommended: true,
    },
    messages: {
      noNewDate:
        'Avoid using new Date(). Use a timezone-aware date utility instead.',
    },
    schema: [],
  },
  create(context: import('eslint').Rule.RuleContext) {
    return {
      NewExpression(node) {
        const { callee } = node;
        const scope = getScopeOfNode(context, node);

        if (callee.type === 'Identifier') {
          if (
            isDateConstructorName(callee.name) &&
            !isUserDefinedInScopeChain(callee.name, scope)
          ) {
            context.report({ node, messageId: 'noNewDate' });
          }
        } else if (
          callee.type === 'MemberExpression' &&
          callee.object.type === 'Identifier'
        ) {
          const objectName = callee.object.name;
          const prop = callee.property;
          const propertyName =
            !callee.computed && prop.type === 'Identifier'
              ? prop.name
              : callee.computed &&
                  prop.type === 'Literal' &&
                  typeof prop.value === 'string'
                ? prop.value
                : null;

          if (
            propertyName !== null &&
            isGlobalDateMemberExpression(objectName, propertyName) &&
            !isUserDefinedInScopeChain(objectName, scope)
          ) {
            context.report({ node, messageId: 'noNewDate' });
          }
        }
      },
    };
  },
};

export default noNewDate;
