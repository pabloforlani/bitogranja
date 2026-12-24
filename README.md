# Bitogranja — Simulador Retro 16-Bit de Minado Cripto

Simulador vertical de granja de minado cripto en estilo **pixel art retro de 16 bits** (paleta neón oscura), construido con **React**, **TypeScript**, **Tailwind CSS v4** y **Capacitor** listo para compilar a **Android**.

## Características Principales

- **Visuales & Assets PNG en `public/assets/`**:
  - 4 fondos evolutivos según nivel del jugador (*Habitación Gamer* → *Sótano Tech* → *Nave de Minado* → *Granja Cryo-Industrial*).
  - Spritesheets PNG animados de rigs mineros (`rig_pc_gamer`, `rig_gpu_starter`, `rig_gpu_pro`, `rig_asic_rack`, `rig_asic_cluster`, `rig_quantum_cryo`) con LEDs parpadeantes, ventiladores rotando y humo/chispas de sobrecalentamiento (`smoke_overheat`).
  - Íconos pixel art optimizados (`bitocoin`, `usd`, `market_chart`, `power_bill`, `hash`, `fan_cooling`, `staking_lock`, `thermometer`, `shop_gem`, `hardware_gpu`, `sound_on/off`) y 6 decoraciones cosméticas colocables en la sala.
- **Presentación & Audio Sintetizado (Web Audio API)**:
  - Pantalla de carga negra con moneda de Bitocoin girando y barra de progreso estilo terminal retro (`"Conectando nodos..."`).
  - Pantalla de título con rigs trabajando en vivo, logo pixel art de Bitogranja y botón **Empezar**.
  - Motor de audio retro (`src/audio/retroAudio.ts`) 100% Web Audio API sin archivos MP3 externos: sonido metálico de moneda ("plin"), efectos térmicos/upgrade y melodía chiptune suave con botón de silencio.
- **Navegación Inferior Fija (4 Pestañas Independientes)**:
  - **Granja**: Vista principal de minado a pantalla completa con sprites animados, partículas y números flotantes al cosechar Bitocoins, barra de progreso de nivel visible con próximo desbloqueo, microobjetivos diarios, gestión de hardware/refrigeración/reparación y videos recompensados opcionales (enfriamiento >80 °C, acelerador `x2` y energía extra).
  - **Mapa**: Mapa interactivo 16-bit con 4 zonas inmobiliarias desbloqueables por nivel (**Suburbio Inicial**, **Valle Frío**, **Parque Industrial**, **Distrito Central**), cada una con pros/contras y compra, venta y alquiler de casas, locales y depósitos tanto propios como P2P entre jugadores.
  - **Mercado**: Exclusivamente trading de `BTO / USD` con precio fluctuante y dos subpestañas: **Spot** y **Futuros** (posiciones **Long** y **Short** con apalancamiento `2x`–`20x` y puntaje reflejado en la Tabla de Líderes).
  - **Tienda**: Monetización Google Play Billing en USD real con tres opciones separadas — **a)** quitar publicidad forzada (`$0.50 USD`, manteniendo videos recompensados opcionales), **b)** débito automático de la boleta de luz con USD virtual (`$1.99 USD`) y **c)** mejora escalonada de tiempo offline (`+1h` por nivel hasta 24h con costo progresivo) — además de paquetes de Gemas Neón, Skins temáticas y Cosméticos.
- **Publicidad (Google AdMob Simulado)**:
  - Videos recompensados opcionales, anuncios intersticiales únicamente al alternar entre **Mapa ↔ Mercado** con cooldown de 3 minutos, y banner pequeño fijo justo encima de la barra de navegación inferior.
- **Arquitectura Desacoplada & Persistencia**:
  - Guardado automático en `localStorage` (`v4`) con cálculo de ganancias offline (`src/engine/miningEngine.ts`) y ciclo eléctrico de 30 días (1 min real = 1 día de juego).
  - Contratos de servicio en `src/services/contracts.ts` listos para conectar **Firebase Authentication**, **Cloud Firestore**, **Google AdMob** y **Google Play Billing** sin modificar la UI.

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
