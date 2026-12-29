import js from '@eslint/js'
import ts from 'typescript-eslint'

export default [
  ...ts.configs.recommended,
  {files:['**/*.ts','**/*.tsx'], rules: js.configs.recommended.rules},
  {files:['**/*.ts','**/*.tsx'], rules:{'no-undef':'off','no-unused-vars':'off','@typescript-eslint/no-unused-vars':'error'}}
]
