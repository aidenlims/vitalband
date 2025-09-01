/*
  VitalBand (ESP32-C3) — BLE Peripheral + MAX30102 (SEN0518) + LIS331HH (SEN0411)
  - Sends "spo2,bpm,fall" via BLE notify once per second
  - I2C pins: SDA=GPIO 8, SCL=GPIO 9
  - Requires libraries: NimBLE-Arduino (h2zero), DFRobot_BloodOxygen_S (+ DFRobot_RTU), DFRobot_LIS
*/

#include <Arduino.h>
#include <Wire.h>
#include <math.h>
#include <NimBLEDevice.h>

#include "DFRobot_BloodOxygen_S.h"      // SEN0518 (MAX30102 module)
#include "DFRobot_LIS.h"                // SEN0411 (LIS331HH accel)

// ---------- I2C & device addresses ----------
#define SDA_PIN 8
#define SCL_PIN 9
#define ADDR_MAX30102 0x57
#define ADDR_LIS331HH 0x19  // change to 0x18 if you moved the address pad

// ---------- Sensors ----------
DFRobot_BloodOxygen_S_I2C ppg(&Wire, ADDR_MAX30102);
DFRobot_LIS331HH_I2C      acce(&Wire, ADDR_LIS331HH);

// ---------- BLE UUIDs & handles ----------
static BLEUUID SVC_UUID("19B10000-E8F2-537E-4F6C-D104768A1214");
static BLEUUID CHR_UUID("19B10001-E8F2-537E-4F6C-D104768A1214");
NimBLECharacteristic* gChar = nullptr;

// ---------- Fall-detection heuristic ----------
const float    FREEFALL_G       = 0.35f;   // resultant accel < this => free-fall
const uint16_t FREEFALL_MS      = 120;     // must last this long
const float    IMPACT_G         = 2.5f;    // spike above this => impact
const uint16_t IMPACT_WINDOW_MS = 1000;    // must see impact within 1s of free-fall
const uint16_t STILL_MS         = 1000;    // stillness after impact
const float    VAR_THRESH       = 0.010f;  // variance threshold (g^2) for stillness

// Sliding variance window of |a| for stillness detection
const int VAR_WIN = 50; // ~0.5 s at 100 Hz
float varBuf[VAR_WIN] = {0};
int   varIdx = 0, varCount = 0;
float varSum = 0, varSumSq = 0;

enum FallState { IDLE, FREEFALL, POST_IMPACT };
FallState fstate = IDLE;
uint32_t tFreeFallStart = 0, tImpact = 0;
bool     fallLatched = false; 
uint32_t fallClearAt = 0;

// ---------- Helpers ----------
inline void varAdd(float x) {
  float old = varBuf[varIdx];
  varSum   -= old;
  varSumSq -= old * old;
  varBuf[varIdx] = x;
  varSum   += x;
  varSumSq += x * x;
  varIdx = (varIdx + 1) % VAR_WIN;
  if (varCount < VAR_WIN) varCount++;
}
inline float varGet() {
  if (!varCount) return 0;
  float mean = varSum / varCount;
  float v = (varSumSq / varCount) - mean * mean;
  return v < 0 ? 0 : v;
}
inline float accelG() {
  // LIS331HH returns mg
  long ax = acce.readAccX();
  long ay = acce.readAccY();
  long az = acce.readAccZ();
  float gx = ax / 1000.0f, gy = ay / 1000.0f, gz = az / 1000.0f;
  return sqrtf(gx*gx + gy*gy + gz*gz);
}

// ---------- Setup ----------
void setup() {
  Serial.begin(115200);

  // I2C
  Wire.setPins(SDA_PIN, SCL_PIN);
  Wire.begin();
  Wire.setClock(100000); // 100 kHz for robustness

  // MAX30102 (SEN0518)
  Serial.println("Init MAX30102...");
  while (!ppg.begin()) { Serial.println("  MAX30102 init failed, retrying..."); delay(500); }
  ppg.sensorStartCollect();
  Serial.println("  MAX30102 OK.");

  // LIS331HH (SEN0411)
  Serial.println("Init LIS331HH...");
  while (!acce.begin()) { Serial.println("  LIS331HH init failed, retrying..."); delay(500); }
  acce.setRange(DFRobot_LIS::eLis331hh_12g);       // ±12 g
  acce.setAcquireRate(DFRobot_LIS::eNormal_100HZ); // 100 Hz
  acce.setHFilterMode(DFRobot_LIS::eCutOffMode2);  // light HPF
  Serial.println("  LIS331HH OK.");

  // BLE init
  NimBLEDevice::init("VB001");  // GAP name (also put in advert)
  NimBLEServer* srv = NimBLEDevice::createServer();
  NimBLEService* svc = srv->createService(SVC_UUID);
  gChar = svc->createCharacteristic(
    CHR_UUID, 
    NIMBLE_PROPERTY::READ | NIMBLE_PROPERTY::NOTIFY
  );
  gChar->setValue("-,--,0"); // placeholder
  svc->start();

  // Advertising payloads
  NimBLEAdvertising* adv = NimBLEDevice::getAdvertising();
  NimBLEAdvertisementData advData;
  advData.setName("VB001");
  advData.setCompleteServices(SVC_UUID);
  adv->setAdvertisementData(advData);

  NimBLEAdvertisementData scanData;
  scanData.setName("VB001");
  adv->setScanResponseData(scanData);

  adv->start();
  Serial.println("BLE advertising as VB001");
}

// ---------- Loop ----------
void loop() {
  static uint32_t lastPPG = 0, lastTX = 0;
  uint32_t now = millis();

  // --- Accelerometer @ ~100 Hz ---
  float a = accelG();
  varAdd(a);

  switch (fstate) {
    case IDLE:
      if (a < FREEFALL_G) {
        if (!tFreeFallStart) tFreeFallStart = now;
        if (now - tFreeFallStart >= FREEFALL_MS) fstate = FREEFALL;
      } else tFreeFallStart = 0;
      break;

    case FREEFALL:
      if (a > IMPACT_G) { fstate = POST_IMPACT; tImpact = now; }
      else if (now - tFreeFallStart > IMPACT_WINDOW_MS) { fstate = IDLE; tFreeFallStart = 0; }
      break;

    case POST_IMPACT: {
      float v = varGet();
      if ((now - tImpact) >= STILL_MS && v < VAR_THRESH) {
        fallLatched = true;
        fallClearAt = now + 5000; // show YES for 5 s
        fstate = IDLE; tFreeFallStart = 0; tImpact = 0;
      }
      if (now - tImpact > 3000) { fstate = IDLE; tFreeFallStart = 0; tImpact = 0; }
    } break;
  }
  if (fallLatched && now > fallClearAt) fallLatched = false;

  // --- PPG poll (updates internally ~every 4 s) ---
  if (now - lastPPG >= 1000) { ppg.getHeartbeatSPO2(); lastPPG = now; }
  auto &r = ppg._sHeartbeatSPO2; // r.SPO2, r.Heartbeat

  // --- BLE notify once per second: "spo2,bpm,fall" ---
  if (now - lastTX >= 1000) {
    char out[24];
    snprintf(out, sizeof(out), "%d,%d,%d", r.SPO2, r.Heartbeat, fallLatched ? 1 : 0);
    gChar->setValue((uint8_t*)out, strlen(out));
    gChar->notify();
    lastTX = now;

    // Optional serial debug
    Serial.print("SpO2: "); Serial.print(r.SPO2);
    Serial.print("%  BPM: "); Serial.print(r.Heartbeat);
    Serial.print("  Fall: "); Serial.println(fallLatched ? "YES" : "NO");
  }

  delay(10); // ~100 Hz accel sampling
}
