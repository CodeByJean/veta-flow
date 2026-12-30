---
name: veta-vue
description: "Rules for Vue 3 and Vuetify work: components, state, UI permissions and tests. Use when creating or changing Vue files."
---

# Vue 3 + Vuetify

- Follow the project's existing conventions first. Ask before adding a dependency.
- Use `<script setup>` unless the project uses another style. Type props and emits if it uses TypeScript.
- Keep data down, events up. Do not mutate props. Use the existing store only for shared state.
- If the project has Vuetify, use its components and theme tokens before custom HTML or CSS. Check the installed version before using its API.
- Handle loading, empty and error states for async data.
- UI permissions only hide actions; the server must enforce them. Say so if it cannot be verified.
- Test behavior, one case per `it`. Keep existing assertions.
