# Configuración de Antigravity para Stick Rōnin 3D

Fecha de instalación: **6 de diciembre de 2026**
Entorno: Antigravity (Windows · PowerShell 5.1) sobre el worktree activo del proyecto (`sumie_game_engine_redesign`, rama de pruebas `dev`).

---

## 1. Qué se ha instalado y dónde

| Elemento | Destino | Origen / Detalle |
|---|---|---|
| **Reglas del proyecto** | `GEMINI.md` (raíz del espacio de trabajo) | Condensado desde `CLAUDE.md` dentro del límite de 24 KB de Antigravity para evitar truncados. `CLAUDE.md` permanece intacto. |
| **Skills del proyecto (60)** | `.agents/skills/<nombre>/SKILL.md` | **Copiadas** (resolviendo enlaces simbólicos, sin mover ni modificar el origen): **59** desde `F:\STICKRONIN\.claude\skills\` + **1** (`tripo-studio-mcp`) desde `C:\Users\eleme\.claude\skills\tripo-studio-mcp\`. No se ha copiado ninguna skill `ig-*`. |
| **Atribución y licencias** | `.agents/skills-terceros.md` | Copiado desde `F:\STICKRONIN\.claude\skills-terceros.md`. |
| **Servidores MCP (global + plugins)** | `C:\Users\eleme\.gemini\config\mcp_config.json` + plugin oficial **Sentry** | Configurados `blender` (activo), `threejs-devtools` (activo, 69 herramientas), `tripo` (pendiente OAuth) y `sentry_sentry` (vía plugin oficial de Sentry, activo y autenticado; entrada duplicada eliminada de `mcp_config.json`). |

### Grupos de las 60 skills instaladas en `.agents/skills/`
- **Flujo de trabajo (rsc, 30):** `asdd`, `analyze`, `automation-strategy`, `clarify`, `connect-tool`, `constitution`, `debug`, `decision-challenge`, `deprecation`, `fable-operator`, `ftd`, `harness`, `idea-refinement`, `implement`, `init`, `orient`, `parallel`, `plan`, `review`, `sdd-init`, `ship`, `simplify-code`, `source-grounded-development`, `specify`, `suggest`, `tasks`, `tidy`, `unslop`, `verify`, `worktrees`.
- **Diseño de juego (7):** `balance-check`, `game-design`, `gamedev-multiplayer`, `level-design`, `procedural-gen`, `roguelike`, `rpg`.
- **Game feel (6):** `audio-design`, `camera-systems`, `game-feel`, `juice-apply`, `juice-principles`, `juice-scan`.
- **Gráficos y Three.js (6):** `particle-system`, `shader-glsl`, `threejs-aaa-graphics-builder`, `threejs-animation`, `threejs-postprocessing`, `threejs-shaders`.
- **Rendimiento (3):** `performance`, `threejs-debug-profiler`, `threejs-performance`.
- **Interfaz (5):** `accessibility`, `design`, `game-ui-ux`, `threejs-game-ui-designer`, `ux`.
- **Calidad (2):** `e2e-testing`, `security-audit`.
- **3D (1):** `tripo-studio-mcp`.

> **Nota sobre Three.js:** las skills de Three.js están escritas para Three.js moderno. En `dev` el juego ya corre sobre **Three.js `0.172.0`** empaquetado localmente en `engine/three-runtime.js` (`main` v1.6 seguía en r128), por lo que las APIs modernas aplican en `dev` comprobando siempre compatibilidad con `SRThree` y `models/zmodel.js`.

---

## 2. Estado de comprobación (solo lectura)

| Componente | Estado | Prueba realizada y resultado observado |
|---|---|---|
| **Reglas (`GEMINI.md`)** | OK | Creado bajo el límite de 24 KB (~5,8 KB) y verificado sin modificar `CLAUDE.md`. |
| **Skills (`.agents/skills/`)** | OK (`60/60` detectadas en vivo) | Las 60 carpetas de `.agents/skills/` (59 del proyecto + `tripo-studio-mcp`) ya aparecen cargadas y activas en la sesión de Antigravity (60/60 con frontmatter YAML válido). |
| **Juego en `http://localhost:8000/index.html`** | OK | Arrancado con `python -m http.server 8000` y abierto en Chrome headless: `title: "Stick Rōnin 3D"`, `THREE.REVISION: "172"`, `ZM.ready: true`, `ZMP.ready: true`, **0 errores de JS ni WebGL** (solo 404 estándar de `favicon.ico` en `http.server`). |
| **MCP `threejs-devtools`** | OK (activo en Antigravity) | Montado en vivo en Antigravity (`threejs-devtools-mcp 0.5.0`, **69 herramientas**: `scene_tree`, `draw_call_breakdown`, `performance_snapshot`, `shader_list`, `material_list`, etc.). Requiere tener arrancado `python -m http.server 8000`. |
| **MCP `blender`** | Activo · falta abrir Blender | Ya conectado en Antigravity (`uvx blender-mcp`, protocolo 18). Llamada de solo lectura `get_addon_status`: el servidor MCP responde bien, pero informa `Addon handshake failed: Connection to Blender lost` porque Blender no está abierto con el servidor del complemento iniciado. |
| **MCP `tripo`** | Configurado · pendiente login OAuth | Añadido `https://msapi.tripo3d.ai/mcp` en `C:\Users\eleme\.gemini\config\mcp_config.json`. Requiere inicio de sesión OAuth manual de Daniel desde Antigravity (sin gastar créditos). |
| **MCP `sentry` (plugin oficial)** | OK (activo y autenticado) | Conectado vía plugin oficial (`sentry_sentry`). Prueba de solo lectura `search_issues` sobre `dsmeshyind/stick-ronin-3d` (`https://de.sentry.io`): devuelve los **5 últimos issues sin resolver** (`STICK-RONIN-3D-D`, `C`, `B`, `9`, `1`). |
| **MCP `cascadeur`** | Instalado y configurado (`581/581` tests) · falta instalar Cascadeur | Clonado `MnxD2A6/cascadeur-mcp` (`v0.5.0a13`) en `C:\Users\eleme\.gemini\config\mcp-servers\cascadeur-mcp` con venv CPython 3.12.16 (`581 passed`), añadido a `mcp_config.json` y acompañado por `models/tools/cascadeur_to_editor.py` + `editor-cascadeur.html`. |
| **Conectores de Google** | No migrables | Google Sheets, Drive, Gmail y Calendar de Claude son conectores propios de Claude (la hoja de equilibrio y el ranking). Si hacen falta en Antigravity, existen plugins oficiales de Google Workspace en el Marketplace de Antigravity. |

---

## 3. Qué tienes que hacer tú a mano, Daniel

1. **Instalar Cascadeur y activar el hook MCP (cuando quieras usarlo):** descarga Cascadeur Free desde `https://cascadeur.com/download` (o Microsoft Store), instala el hook una sola vez con `C:\Users\eleme\.gemini\config\mcp-servers\cascadeur-mcp\.venv\Scripts\python.exe -m cascadeur_mcp.manage install-host --cascadeur-home "C:\Program Files\Cascadeur" --apply` y recarga MCP Servers en Antigravity.
2. **Iniciar sesión (OAuth) en `tripo`:** desde **Opciones adicionales (`...`) → MCP Servers**, pulsa conectar/iniciar sesión en `tripo` con tu cuenta en el navegador. (Recuerda: nunca gastaremos créditos sin tu aprobación previa con el precio delante.)
2. **Cuando quieras usar el MCP de `blender`:** abre Blender, ve al panel lateral `N` → **BlenderMCP** y pulsa **Start MCP Server** (si pide actualizar el complemento, ejecuta `uvx mcp-for-blender install-addon`).
3. **Cuando quieras inspeccionar la escena con `threejs-devtools`:** ten arrancado `python -m http.server 8000` en la carpeta del proyecto (el MCP se conecta a `http://localhost:8000/index.html`).
4. **Confirmar si quieres subir esta configuración a `dev`:** por ahora no se ha hecho commit ni push (esperando tu OK). Además, `C:\Users\eleme\.gemini\config\mcp_config.json` vive fuera del repositorio y no contiene ningún token.
