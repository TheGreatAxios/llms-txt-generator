import * as ts from 'typescript';
import type { FunctionInfo, ClassInfo } from '../types.js';

/**
 * Extract information from TypeScript/JavaScript files using AST
 */
export class TypeScriptParser {
  private program: ts.Program;
  private checker: ts.TypeChecker;

  constructor(filePath: string) {
    const config = ts.parseJsonConfigFileContent(
      { compilerOptions: { allowJs: true, checkJs: true } },
      ts.sys,
      process.cwd(),
    );

    this.program = ts.createProgram([filePath], config.options);
    this.checker = this.program.getTypeChecker();
  }

  /**
   * Parse a file and extract exports, functions, classes
   */
  parse(sourceFile: ts.SourceFile): {
    exports: string[];
    functions: FunctionInfo[];
    classes: ClassInfo[];
  } {
    const exports: string[] = [];
    const functions: FunctionInfo[] = [];
    const classes: ClassInfo[] = [];

    const visit = (node: ts.Node) => {
      // Extract exports
      if (ts.isExportDeclaration(node)) {
        if (node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
          exports.push(node.moduleSpecifier.text);
        }
      }

      if (ts.isVariableStatement(node) && this.isExported(node)) {
        node.declarationList.declarations.forEach((declaration) => {
          if (declaration.name) {
            exports.push(declaration.name.getText());
          }
        });
      }

      // Extract functions
      if (ts.isFunctionDeclaration(node) && node.name) {
        const info = this.extractFunctionInfo(node);
        if (info) functions.push(info);
        if (this.isExported(node)) {
          exports.push(node.name.getText());
        }
      }

      // Extract arrow functions assigned to variables
      if (ts.isVariableStatement(node)) {
        node.declarationList.declarations.forEach((declaration) => {
          if (ts.isVariableDeclaration(declaration) && declaration.initializer) {
            if (
              ts.isArrowFunction(declaration.initializer) ||
              ts.isFunctionExpression(declaration.initializer)
            ) {
              const info = this.extractArrowFunctionInfo(declaration);
              if (info) functions.push(info);
            }
            if (this.isExported(node)) {
              exports.push(declaration.name?.getText() ?? '');
            }
          }
        });
      }

      // Extract classes
      if (ts.isClassDeclaration(node) && node.name) {
        const info = this.extractClassInfo(node);
        if (info) classes.push(info);
        if (this.isExported(node)) {
          exports.push(node.name.getText());
        }
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return { exports, functions, classes };
  }

  private isExported(node: ts.Node): boolean {
    const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined;
    return modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false;
  }

  private extractFunctionInfo(node: ts.FunctionDeclaration): FunctionInfo | null {
    if (!node.name) return null;

    const parameters = node.parameters.map((p) => p.name.getText());
    const returnType = node.type?.getText();

    return {
      name: node.name.getText(),
      parameters,
      returnType,
    };
  }

  private extractArrowFunctionInfo(
    declaration: ts.VariableDeclaration,
  ): FunctionInfo | null {
    if (!declaration.name || !declaration.initializer) return null;

    const name = declaration.name.getText();
    const initializer = declaration.initializer;

    let parameters: string[] = [];
    let returnType: string | undefined;

    if (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)) {
      parameters = initializer.parameters.map((p) => p.name.getText());
      returnType = initializer.type?.getText();
    }

    return { name, parameters, returnType };
  }

  private extractClassInfo(node: ts.ClassDeclaration): ClassInfo | null {
    if (!node.name) return null;

    const methods: string[] = [];
    const properties: string[] = [];

    node.members.forEach((member) => {
      if (ts.isMethodDeclaration(member) && member.name) {
        methods.push(member.name.getText());
      } else if (
        (ts.isPropertyDeclaration(member) || ts.isPropertySignature(member)) &&
        member.name
      ) {
        properties.push(member.name.getText());
      }
    });

    const heritageClauses = node.heritageClauses;
    let extendsClause: string | undefined;
    let implementsClauses: string[] = [];

    if (heritageClauses) {
      for (const clause of heritageClauses) {
        if (clause.token === ts.SyntaxKind.ExtendsKeyword) {
          extendsClause = clause.types[0]?.expression.getText();
        } else if (clause.token === ts.SyntaxKind.ImplementsKeyword) {
          implementsClauses = clause.types.map((t) => t.expression.getText());
        }
      }
    }

    return {
      name: node.name.getText(),
      extends: extendsClause,
      implements: implementsClauses.length > 0 ? implementsClauses : undefined,
      methods,
      properties,
    };
  }
}

/**
 * Parse TypeScript/JavaScript file and extract information
 */
export function parseTypeScriptFile(filePath: string, content: string): {
  exports: string[];
  functions: FunctionInfo[];
  classes: ClassInfo[];
} {
  const sourceFile = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
  );

  const parser = new TypeScriptParser(filePath);
  return parser.parse(sourceFile);
}
