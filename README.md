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
- **Core Loop Económico & Panel Inferior (3 Pestañas)**:
  - Minería automática en Hashes (`MH/s` → `GH/s` → `TH/s`) generando **Bitocoins (BTO)** con 6 niveles progresivos de hardware y curva de progresión extendida.
  - **Economía Dual (BTO + USD) y Mercado Fluctuante**: Cotización `BTO / USD` en tiempo real con ciclos aleatorios (**Alcista**, **Bull Run**, **Lateral**, **Bajista** y **Crash**) y gráfico retro en vivo. Cambiá BTO por USD en el mejor momento para pagar la luz y comprar hardware/refrigeración (o comprá BTO en caídas).
  - **Factura de Luz y Consumo Eléctrico**: Cada rig y sistema de refrigeración consume Watts (`W` → `kW`) que acumulan boleta en USD. Si superás el límite impago de tu sala, se corta la luz y los rigs se detienen hasta reconectar.
  - Control térmico global con alerta y penalización al superar **80°C**, enfriamiento manual y enfriamiento criogénico / por anuncio recompensado simulado.
  - **Staking**: Pools de distintos plazos con intereses pasivos en BTO y multiplicadores de hashrate activos.
  - **Panel Inferior**: `Hardware` (6 tiers de rigs, overclock BIOS y refrigeración en USD), `Mercado` (exchange BTO/USD en vivo) y `Tienda` (paquetes IAP simulados y cosméticos puramente estéticos).
- **Arquitectura Desacoplada & Persistencia**:
  - Guardado automático en `localStorage` con cálculo de ganancias offline (`src/engine/miningEngine.ts`).
  - Contratos de servicio en `src/services/contracts.ts` listos para conectar **Firebase Authentication**, **Cloud Firestore** (validación y progreso offline en servidor) y **Google Play Billing** sin modificar la UI.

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
