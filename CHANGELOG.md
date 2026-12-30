# Changelog

## 0.6.2
### Agregado
- Tabla de agentes probados en el README.

## 0.6.1
### Corregido
- El bloque de `AGENTS.md` exige leer las extensiones que correspondan a los archivos que se tocan (Codex no cargó `veta-vue`).

## 0.6.0
### Agregado
- `doctor`: diagnóstico de solo lectura de instalación y configuración.
- Este changelog.
### Cambiado
- `init` y `update` muestran `sin cambios` en los archivos que ya estaban al día.

## 0.5.0
### Agregado
- Extensiones con `add` y `remove`; la primera es `vue` (Vue 3 + Vuetify).

## 0.4.0
### Agregado
- El agente pregunta antes de programar cuando falta información que cambia el resultado.
- Las specs terminadas se archivan en `.veta/history/`.
- Tiempo límite para los comandos de verificación y errores claros de configuración.

## 0.3.3
### Corregido
- El QA aislado ya no intenta ejecutar comandos.
- `init` usa la fecha local.

## 0.3.2
Incluye los cambios de la 0.3.1, que no se publicó por separado.
### Agregado
- `--force` reemplaza archivos del framework dejando respaldo.
- Aviso de reglas antiguas duplicadas en `AGENTS.md`.
### Corregido
- Proyectos sin `package.json` o sin carpeta `src/`.

## 0.3.0
### Agregado
- `--dry-run`, `uninstall`, licencia MIT y README.

## 0.2.0
### Agregado
- Primera versión instalable: `init` y `update`.
- `check` ejecuta los comandos de verificación de `.veta/config.json`.
