# veta-flow

Flujo liviano para trabajar con agentes de código: specs según el riesgo y verificación ejecutable.

> Experimental. Requiere Node 18 o superior.

## Agentes probados

"Soportado" significa que pasó los tres casos de prueba (cambio directo, pedido ambiguo y cambio de permisos) en una app Vue de ejemplo. No garantiza que el agente siga siempre las instrucciones.

| Agente | Versión | VETA | Fecha |
|---|---|---|---|
| Codex CLI | 0.180.0 | 0.6.1 | 2026-12-30 |
| Antigravity (app) | 2.43.1 | 0.5.0 | 2026-12-29 |

Claude Code, OpenCode y otros: sin probar.

## Uso

```bash
npx github:CodeByJean/veta-flow init
npx github:CodeByJean/veta-flow update
npx github:CodeByJean/veta-flow doctor
npx github:CodeByJean/veta-flow uninstall
```

Agrega `--dry-run` para ver los cambios sin aplicarlos.

Si instalaste VETA a mano, `init --force` reemplaza los archivos del framework y guarda un respaldo `.bak` de cada uno.

## Extensiones

```bash
npx github:CodeByJean/veta-flow add vue
npx github:CodeByJean/veta-flow remove vue
```

## Cómo funciona

1. Un cambio claro y de bajo riesgo se implementa directo.
2. Si algo que cambiaría el resultado no está claro, el agente pregunta.
3. Si toca contratos, datos, permisos, seguridad o arquitectura, escribe antes una spec corta, que al terminar se archiva en `.veta/history/`.
4. `npm run veta:check` revisa la estructura y ejecuta tus comandos de verificación.

## Configuración

`.veta/config.json`:

```json
{
  "verify": ["npm run test", "npm run build"],
  "srcDirs": ["src"],
  "limits": { "bootTokens": 800, "specLines": 50 }
}
```

Las reglas propias del proyecto van en `.veta/checks.mjs` (opcional): exporta una función que recibe la raíz y devuelve una lista de errores.

`update` y `uninstall` respetan los archivos que hayas editado. `uninstall` conserva tu memoria y configuración.

## Licencia

MIT
