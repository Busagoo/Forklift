# Forklift GMAO / ERP & Seguridad Operativa (Res. SRT 960/15)

Sistema GMAO (Gestión del Mantenimiento Asistido por Ordenador), ERP y Seguridad Operativa verticalizado para empresas de **alquiler, servicio técnico, mantenimiento y operación industrial de autoelevadores (montacargas/forklifts)** bajo la normativa argentina.

---

## 1. Arquitectura Técnica del Sistema

```
                      ┌────────────────────────────────────────────────────────┐
                      │              Next.js 14 App Router (PWA)               │
                      │ ┌──────────────────────┬─────────────────────────────┐ │
                      │ │  Dashboard Admin ERP │  App Mobile Operador / Tech │ │
                      │ │  (Desktop / Taller)  │  (Sleek Titanium Bezel PWA) │ │
                      │ └──────────┬───────────┴──────────────┬──────────────┘ │
                      └────────────┼──────────────────────────┼────────────────┘
                                   │                          │
                             Server Actions / REST Endpoints / RPC
                                   │                          │
                      ┌────────────▼──────────────────────────▼────────────────┐
                      │                   Capa de Servicios                    │
                      │  - PreventiveMaintenanceEngine (Horómetro & Escalones) │
                      │  - Srt960CompliancePipeline (Etapas 1, 2, 3 y 4)       │
                      │  - LockoutTagoutService (Protocolo LOTO Automático)    │
                      │  - Stock & Parts Consumption Service                   │
                      └──────────────────────┬─────────────────────────────────┘
                                             │
                      ┌──────────────────────▼─────────────────────────────────┐
                      │                  Prisma ORM                            │
                      └──────────────────────┬─────────────────────────────────┘
                                             │
                      ┌──────────────────────▼─────────────────────────────────┐
                      │            PostgreSQL Database                         │
                      │  (Tablas transaccionales, auditoría, índices y logs)   │
                      └────────────────────────────────────────────────────────┘
```

---

## 2. Marco Normativo Argentino Integrado

- **Res. SRT 960/2015:** Marco de Higiene y Seguridad en el Trabajo para la Operación Segura de Autoelevadores (Superintendencia de Riesgos del Trabajo).
- **Ley 19.587 / Dec. 351/79:** Higiene y Seguridad en el Trabajo en la República Argentina.
- **Norma IRAM 8411:** Vehículos industriales: Seguridad en fabricación y operación.
- **Norma IRAM 8412-1:** Placas de identificación, diagramas de carga e información en castellano y unidades SIMELA.

---

## 3. Pipeline de Cumplimiento Diario (4 Etapas)

### Etapa 1: Autorización del Operador (`PRE_SHIFT_START`)
- **Credencial Digital Habilitada (Art. 6):** Nombre, DNI, foto, vencimiento anual, clases de autoelevador autorizadas por el empleador (Clase 1, 4, 5).
- **Apto Psicofísico (Art. 7):** Examen médico ocupacional específico vigente (validez 365 días).
- **Capacitación (Art. 8-10):** Curso inicial mínimo 10 hs con examen o actualización anual de 2 hs.
- **EPP Obligatorio Diario (Ley 19.587):** Calzado con puntera de acero, chaleco reflectivo, protección auditiva, casco de seguridad.

### Etapa 2: Checklist Pre-Operacional Digital (`ENGINE_OFF` / `ENGINE_RUNNING`)
- **Motor Apagado:** FOPS/ROPS, horquillas (desgaste en talón < 10% según ISO 5057), cadenas de elevación simétricas, neumáticos/macizos, extintor triclase ABC con carga vigente y manómetro en verde, placa de carga IRAM 8412-1 en castellano (kg/mm).
- **Fluidos y Energía:** Cero fugas debajo de chasis, niveles de servicio, garrafa GLP con abrazaderas / batería sin sulfatación.
- **Motor en Marcha:** Cinturón inercial, alarma de marcha atrás audible, baliza destellante ámbar, bocina, freno de servicio y mano en rampa, dirección hidráulica y movimientos suaves de mástil.

### Etapa 3: Normas Operativas y Estándares de Tránsito (`DURING_OPERATION`)
- **Prohibiciones Críticas:** Prohibido elevar personas en horquillas o pallets, prohibido peatones bajo carga, prohibido uso de celular/auriculares, prohibido izaje compartido sin cálculo de ingeniería.
- **Estándares de Circulación:** Despeje de horquillas entre 15 y 20 cm del suelo con mástil hacia atrás; marcha atrás obligatoria si la carga obstruye la visión delantera; en pendientes, la carga siempre debe mirar hacia la parte alta; velocidad restringida según cartelería de planta.

### Etapa 4: Fin de Turno y Estacionamiento (`AT_SHIFT_END_OR_PARKING`)
- Dársena designada sin obstruir extintores ni salidas de emergencia.
- Horquillas apoyadas planas al piso, freno de mano aplicado, mandos neutros.
- Retiro de llave de contacto / código para impedir uso no autorizado.
- Registro de horómetro final y firma digital de la planilla.

---

## 4. Política Lockout / Tagout (LOTO - "FUERA DE SERVICIO")

Si cualquier chequeo crítico o de Etapa 1 resulta **NO CONFORME (NC)**:
1. **Detención inmediata** del autoelevador.
2. **Colocación de la tarjeta física y digital "FUERA DE SERVICIO"** (con número de TAG generado automáticamente).
3. **Retiro de la llave de ignición** y depósito en Higiene y Seguridad / Taller.
4. **Despacho automático de Ticket Correctivo Urgente** con prioridad `URGENTE_MAQUINA_PARADA` en el GMAO.
5. **Bloqueo de arranque** hasta la liberación y firma escrita de un técnico mecánico habilitado.

---

## 5. Puesta en Marcha

```powershell
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor Next.js
npm run dev
```

En la barra superior de `http://localhost:3000` podrás conmutar en vivo entre:
- **App Operador (SRT 960):** Con marco ultra estético de smartphone, credencial con QR, checklist por etapas y disparador LOTO.
- **App Técnico (OTs):** Horómetro, diagnóstico, imputación de repuestos y canvas de firma.
- **Dashboard Admin:** Vista completa de disponibilidad de flota, órdenes de trabajo y vencimientos.
