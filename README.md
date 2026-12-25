# Bitogranja — Simulador Retro 16-Bit de Minado Cripto

Simulador vertical de granja de minado cripto en estilo **pixel art retro de 16 bits** (paleta neón oscura), construido con **React**, **TypeScript**, **Tailwind CSS v4** y **Capacitor** listo para compilar a **Android**.

## Características Principales

- **Visuales & Assets PNG en `public/assets/`**:
  - 4 fondos evolutivos según nivel del jugador (*Habitación Gamer* → *Sótano Tech* → *Nave de Minado* → *Granja Cryo-Industrial*).
  - Spritesheets PNG animados de rigs mineros (`rig_pc_gamer`, `rig_gpu_starter`, `rig_gpu_pro`, `rig_asic_rack`, `rig_asic_cluster`, `rig_quantum_cryo`) con LEDs parpadeantes, ventiladores rotando y humo/chispas de sobrecalentamiento (`smoke_overheat`).
  - Íconos pixel art optimizados (`bitocoin`, `usd`, `market_chart`, `power_bill`, `hash`, `fan_cooling`, `staking_lock`, `thermometer`, `shop_bag`, `investor_trophy`, `hardware_gpu`, `map_pin`, `sound_on/off`), 4 mapas aéreos de distritos, 9 sprites de edificios y 6 decoraciones cosméticas colocables en la sala.
- **Presentación & Audio Sintetizado (Web Audio API)**:
  - Pantalla de carga negra con moneda de Bitocoin girando y barra de progreso estilo terminal retro (`"Conectando nodos..."`).
  - Pantalla de título con rigs trabajando en vivo, logo pixel art de Bitogranja y botón **Empezar**.
  - Motor de audio retro (`src/audio/retroAudio.ts`) 100% Web Audio API sin archivos MP3 externos: sonido metálico de moneda ("plin"), efectos térmicos/upgrade y melodía chiptune suave con botón de silencio.
- **Navegación Inferior Fija (4 Pestañas Independientes)**:
  - **Granja**: Vista principal de minado a pantalla completa con sprites animados, partículas y números flotantes al cosechar Bitocoins, barra de progreso de nivel visible, microobjetivos diarios, gestión de hardware/refrigeración/reparación (acelerable con Dólar Virtual) y videos recompensados opcionales.
  - **Mapa Aéreo Interactivo (2 Niveles)**: Nivel 1 con vista general de 4 distritos (`Suburbio Inicial`, `Valle Frío`, `Parque Industrial`, `Distrito Central`) y Nivel 2 con zoom animado sobre calles y edificios pixel art, indicadores visuales por color (`En venta`, `Alquilado`, `Red Minera`), tarjeta inferior de acciones y botón flotante de **Top Inversores**.
  - **Mercado**: Exclusivamente trading de `BTO / USD` con precio fluctuante y dos subpestañas: **Spot** y **Futuros** (posiciones **Long** y **Short** con apalancamiento `2x`–`20x` y puntaje reflejado en la Tabla de Líderes).
  - **Tienda & Economía Unificada en Dólar Virtual**: Todo el ecosistema (aceleración de tiempos, mantenimiento eléctrico automático, ampliación offline, skins pixel art, decoración e inmuebles) opera con **Dólar Virtual** + **Bitocoin**, acompañado por Google Play Billing (`$0.50` sin publicidad forzada, débito automático, `+1h` offline escalonado y paquetes de Dólar Virtual) y acceso al ranking **Top Inversores**.
- **Publicidad (Google AdMob Simulado)**:
  - Videos recompensados opcionales, anuncios intersticiales únicamente al alternar entre **Mapa ↔ Mercado** con cooldown de 3 minutos, y banner pequeño fijo justo encima de la barra de navegación inferior.
- **Arquitectura Desacoplada, Caché & Seguridad Firestore**:
  - Guardado automático en `localStorage` (`v5`, con migración automática segura de cuentas anteriores) y caché TTL en cliente para rankings (`src/services/investorRankingService.ts`).
  - Reglas de seguridad en `firestore.rules` bloqueando modificaciones desde cliente sobre `usd`, `bitocoins`, `totalAportes`, `nivelInversor` y entitlements de Play Billing (actualizables únicamente por Cloud Functions / servidor).

## Comandos

```bash
# Instalar dependencias
npm install

# Ejecutar servidor de desarrollo
npm run dev

# Compilar build de producción
npm run build

# Sincronizar assets web con el proyecto Android de Capacitor
npm run cap:sync

# Abrir en Android Studio para compilar APK / AAB
npm run cap:open:android

# Regenerar / optimizar assets pixel art PNG
python3 scripts/generate_assets.py
```
