declare module 'graphql-depth-limit' {
  import { ValidationRule } from 'graphql';
  export default function depthLimit(maxDepth: number): ValidationRule;
}

declare module 'json2csv' {
  export class Parser {
    constructor(opts?: any);
    parse(data: any): string;
  }
}
