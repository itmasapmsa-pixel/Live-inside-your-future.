import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ActivityEntry,
  AutomationScene,
  EnergyState,
  EnvironmentState,
  FamilyMember,
  FloorId,
  GraphicsQuality,
  HardwareConfig,
  IntelligentModeConfig,
  LivingInteractionState,
  OperatingMode,
  SecurityEvent,
  SmartDevice,
  UserRole,
  WaterSystemState,
} from '../types/smartHome';
import {
  INITIAL_FAMILY,
  INITIAL_INTELLIGENT_MODES,
  INITIAL_SCENES,
  INITIAL_SECURITY_EVENTS,
  createInitialDevices,
} from '../data/seedSmartHome';
import { playDoorSound, playSceneChime, playSoftClick } from '../utils/sound';

const STORAGE_KEY = 'luxora_smart_living_state_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'warning' | 'success';
}

interface SmartHomeContextValue {
  devices: SmartDevice[];
  scenes: AutomationScene[];
  intelligentModes: IntelligentModeConfig[];
  securityEvents: SecurityEvent[];
  familyMembers: FamilyMember[];
  activeMember: FamilyMember;
  activityLog: ActivityEntry[];
  operatingMode: OperatingMode;
  graphicsQuality: GraphicsQuality;
  soundEnabled: boolean;
  water: WaterSystemState;
  energy: EnergyState;
  environment: EnvironmentState;
  living: LivingInteractionState;
  hardware: HardwareConfig;
  awayModeArmed: boolean;
  activeSceneId: string | null;
  toast: ToastMessage | null;
  totalPowerKw: number;
  onlineCount: number;
  offlineCount: number;
  // Actions
  setOperatingMode: (mode: OperatingMode) => void;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  setSoundEnabled: (v: boolean) => void;
  switchMember: (memberId: string) => void;
  toggleDevice: (deviceId: string) => void;
  updateDevice: (deviceId: string, patch: Partial<SmartDevice>) => void;
  toggleRoomLights: (roomId: string, on: boolean) => void;
  toggleFloorLights: (floorId: FloorId, on: boolean) => void;
  toggleAllLights: (on: boolean) => void;
  activateScene: (sceneId: string) => void;
  updateScene: (sceneId: string, patch: Partial<AutomationScene>) => void;
  toggleIntelligentMode: (modeId: IntelligentModeConfig['id']) => void;
  updateIntelligentModeThreshold: (modeId: IntelligentModeConfig['id'], value: number) => void;
  setEnvironment: (patch: Partial<EnvironmentState>) => void;
  toggleWaterPump: () => void;
  updateWaterSettings: (patch: Partial<WaterSystemState>) => void;
  setAwayModeArmed: (armed: boolean) => void;
  setLivingAction: (patch: Partial<LivingInteractionState>) => void;
  performLivingInteraction: (actionId: string) => void;
  updateEnergySettings: (patch: Partial<EnergyState>) => void;
  resetAllData: () => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  canAccessDevice: (device: SmartDevice) => boolean;
}

const SmartHomeContext = createContext<SmartHomeContextValue | null>(null);

function computeDeviceWatts(device: SmartDevice): number {
  if (!device.isOn) return device.type === 'sensor' ? 2 : 0;
  switch (device.type) {
    case 'light':
    case 'rgb_light':
      return Math.round((device.wattage * (device.level ?? 80)) / 100);
    case 'fan':
      return Math.round(18 + (device.speed ?? 1) * 12);
    case 'ac': {
      const temp = device.temperature ?? 22;
      const ecoFactor = device.mode === 'eco' ? 0.72 : 1;
      return Math.round((860 + Math.max(0, 26 - temp) * 75) * ecoFactor);
    }
    case 'curtain':
    case 'door':
    case 'garage_door':
      return 0;
    case 'solar':
      return 0;
    default:
      return device.wattage;
  }
}

function nowTimeStr() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export const SmartHomeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [devices, setDevices] = useState<SmartDevice[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.devices) && parsed.devices.length > 20) return parsed.devices;
      }
    } catch {
      // ignore corrupt cache
    }
    return createInitialDevices();
  });

  const [scenes, setScenes] = useState<AutomationScene[]>(INITIAL_SCENES);
  const [intelligentModes, setIntelligentModes] = useState<IntelligentModeConfig[]>(INITIAL_INTELLIGENT_MODES);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>(INITIAL_SECURITY_EVENTS);
  const [familyMembers] = useState<FamilyMember[]>(INITIAL_FAMILY);
  const [activeMemberId, setActiveMemberId] = useState<string>('usr_admin');
  const [operatingMode, setOperatingModeState] = useState<OperatingMode>('DEMO');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('high');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [awayModeArmed, setAwayModeArmedState] = useState<boolean>(false);
  const [activeSceneId, setActiveSceneId] = useState<string | null>('welcome_home');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);

  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([
    {
      id: 'act_1',
      timestamp: '20:30',
      actor: 'Aarav Mehta',
      role: 'admin',
      action: 'Activated scene',
      target: 'Welcome Home',
      mode: 'DEMO',
    },
    {
      id: 'act_2',
      timestamp: '20:14',
      actor: 'Priya Mehta',
      role: 'member',
      action: 'Set AC to 21.5°C',
      target: 'Master Suite AC',
      mode: 'DEMO',
    },
  ]);

  const [water, setWater] = useState<WaterSystemState>({
    overheadTankPercent: 74,
    overheadCapacityLiters: 5000,
    undergroundTankPercent: 86,
    undergroundCapacityLiters: 12000,
    pumpRunning: false,
    pumpScheduleEnabled: true,
    pumpScheduleWindow: '06:00 – 07:30',
    overflowAlert: false,
    leakDetected: false,
    dailyConsumptionLiters: 642,
  });

  const [energy, setEnergy] = useState<EnergyState>({
    solarGenerationKw: 1.4,
    batteryPercent: 84,
    batteryCapacityKwh: 13.5,
    gridImportKw: 1.8,
    costPerKwh: 0.16,
    dailyKwh: 28.4,
    alertThresholdKw: 6.5,
    acEnergyLimitC: 25,
  });

  const [environment, setEnvironmentState] = useState<EnvironmentState>({
    timeOfDay: 18.6, // Golden blue-hour dusk showcasing architecture & lighting immediately
    autoCycle: false,
    weather: 'clear',
    windStrength: 0.35,
    outdoorTempC: 24,
    outdoorHumidity: 54,
    indoorAvgTempC: 22.4,
    indoorAvgHumidity: 47,
    weatherSource: 'simulated',
  });

  const [living, setLiving] = useState<LivingInteractionState>({
    posture: 'standing',
    activeLabel: null,
    fridgeOpen: false,
    cabinetOpen: false,
    stoveOn: false,
    showerOn: false,
    tapOn: false,
    exhaustOn: false,
    tvOn: true,
    theatreScreenOn: true,
  });

  const [hardware, setHardware] = useState<HardwareConfig>({
    homeAssistantConfigured: false,
    mqttConfigured: false,
    weatherApiConfigured: false,
    bridgeStatus: 'demo_active',
    lastSyncTime: null,
  });

  const activeMember = useMemo(
    () => familyMembers.find((m) => m.id === activeMemberId) ?? familyMembers[0],
    [familyMembers, activeMemberId]
  );

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: `${Date.now()}`, text, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const addActivity = useCallback(
    (action: string, target: string) => {
      setActivityLog((prev) => [
        {
          id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTimeStr(),
          actor: activeMember.name,
          role: activeMember.role,
          action,
          target,
          mode: operatingMode,
        },
        ...prev.slice(0, 39),
      ]);
    },
    [activeMember, operatingMode]
  );

  const pushSecurityEvent = useCallback(
    (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => {
      setSecurityEvents((prev) => [
        { ...event, id: `evt_${Date.now()}`, timestamp: nowTimeStr() },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  // Check backend hardware bridge status once on load
  useEffect(() => {
    let active = true;
    fetch('/api/hardware/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setHardware({
          homeAssistantConfigured: Boolean(data.homeAssistantConfigured),
          mqttConfigured: Boolean(data.mqttConfigured),
          weatherApiConfigured: Boolean(data.weatherApiConfigured),
          bridgeStatus: data.homeAssistantConfigured || data.mqttConfigured ? 'connected' : 'demo_active',
          lastSyncTime: nowTimeStr(),
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  // Persist key device & environment state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ devices }));
    } catch {
      // ignore storage quota errors
    }
  }, [devices]);

  // Real-time simulated environment cycle & water/solar physics tick
  useEffect(() => {
    const timer = window.setInterval(() => {
      setEnvironmentState((prev) => {
        if (!prev.autoCycle) return prev;
        const nextHour = (prev.timeOfDay + 0.08) % 24;
        return { ...prev, timeOfDay: nextHour };
      });

      setWater((prev) => {
        const smartWaterEnabled = intelligentModes.find((m) => m.id === 'smart_water')?.enabled ?? false;
        const startLevel = intelligentModes.find((m) => m.id === 'smart_water')?.thresholdValue ?? 30;
        let pumpRunning = prev.pumpRunning;
        if (smartWaterEnabled && !pumpRunning && prev.overheadTankPercent <= startLevel) {
          pumpRunning = true;
        }
        if (pumpRunning && prev.overheadTankPercent >= 96) {
          pumpRunning = false;
        }
        const delta = pumpRunning ? 1.4 : -0.15;
        const nextOverhead = Math.max(8, Math.min(100, Number((prev.overheadTankPercent + delta).toFixed(1))));
        const nextUnderground = pumpRunning
          ? Math.max(15, Number((prev.undergroundTankPercent - 0.5).toFixed(1)))
          : prev.undergroundTankPercent;
        return {
          ...prev,
          pumpRunning,
          overheadTankPercent: nextOverhead,
          undergroundTankPercent: nextUnderground,
          overflowAlert: nextOverhead >= 99,
          dailyConsumptionLiters: Math.round(prev.dailyConsumptionLiters + (delta < 0 ? 1 : 0)),
        };
      });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [intelligentModes]);

  // Recompute solar output based on time of day & weather
  useEffect(() => {
    const hour = environment.timeOfDay;
    const sunCurve = hour > 6 && hour < 18.5 ? Math.sin(((hour - 6) / 12.5) * Math.PI) : 0;
    const weatherFactor =
      environment.weather === 'clear' ? 1 : environment.weather === 'cloudy' ? 0.52 : 0.22;
    const solarKw = Number((6.4 * sunCurve * weatherFactor).toFixed(2));
    setEnergy((prev) => ({
      ...prev,
      solarGenerationKw: solarKw,
    }));
  }, [environment.timeOfDay, environment.weather]);

  // Fix outdoor temp properly whenever time or weather changes
  useEffect(() => {
    const hour = environment.timeOfDay;
    const tempBase = 21 + Math.sin(((hour - 8) / 24) * Math.PI * 2) * 5;
    const weatherShift = environment.weather === 'rain' ? -3 : environment.weather === 'cloudy' ? -1.2 : 0;
    setEnvironmentState((prev) => ({
      ...prev,
      outdoorTempC: Number((tempBase + weatherShift).toFixed(1)),
      outdoorHumidity: environment.weather === 'rain' ? 84 : environment.weather === 'cloudy' ? 66 : 52,
    }));
  }, [environment.timeOfDay, environment.weather]);

  // Sync live metrics derived from active devices
  const totalPowerWatts = useMemo(
    () => devices.reduce((sum, d) => sum + (d.isOn ? computeDeviceWatts(d) : 0), 0),
    [devices]
  );
  const totalPowerKw = Number((totalPowerWatts / 1000).toFixed(2));
  const onlineCount = useMemo(
    () => devices.filter((d) => d.connectionState === 'online').length,
    [devices]
  );
  const offlineCount = useMemo(
    () => devices.filter((d) => d.connectionState === 'offline').length,
    [devices]
  );

  // Sync grid import against live total load vs solar
  useEffect(() => {
    setEnergy((prev) => ({
      ...prev,
      gridImportKw: Number(Math.max(0, totalPowerKw - prev.solarGenerationKw).toFixed(2)),
    }));
  }, [totalPowerKw]);

  const canAccessDevice = useCallback(
    (device: SmartDevice) => device.allowedRoles.includes(activeMember.role),
    [activeMember.role]
  );

  const forwardLiveCommandIfNeeded = useCallback(
    async (deviceId: string, patch: Partial<SmartDevice>) => {
      if (operatingMode !== 'LIVE') return;
      try {
        const res = await fetch('/api/hardware/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId, patch }),
        });
        const data = await res.json();
        if (!res.ok || !data.confirmed) {
          showToast(
            data.message || 'Live hardware bridge is not configured. Change applied in virtual preview only.',
            'warning'
          );
        } else {
          setDevices((prev) =>
            prev.map((d) => (d.id === deviceId ? { ...d, hardwareSyncConfirmed: true } : d))
          );
          showToast(`Hardware confirmed update for ${deviceId}`, 'success');
        }
      } catch {
        showToast('Could not reach hardware bridge endpoint.', 'warning');
      }
    },
    [operatingMode, showToast]
  );

  const updateDevice = useCallback(
    (deviceId: string, patch: Partial<SmartDevice>) => {
      const target = devices.find((d) => d.id === deviceId);
      if (!target) return;
      if (!canAccessDevice(target)) {
        showToast(`${activeMember.name} (${activeMember.role}) does not have permission for ${target.name}.`, 'warning');
        return;
      }

      setDevices((prev) =>
        prev.map((d) => {
          if (d.id !== deviceId) return d;
          const next = { ...d, ...patch, lastUpdated: new Date().toISOString() };
          next.currentWatts = computeDeviceWatts(next);
          if (next.type === 'lock') next.sensorValue = next.isOn ? 'Locked' : 'Unlocked';
          if (next.type === 'garage_door') next.sensorValue = next.isOn ? 'Open' : 'Closed';
          return next;
        })
      );

      // Keep living state in sync for animated appliances
      if (deviceId === 'liv_tv' && patch.isOn !== undefined) {
        setLiving((p) => ({ ...p, tvOn: Boolean(patch.isOn) }));
      }
      if (deviceId === 'ht_projector' && patch.isOn !== undefined) {
        setLiving((p) => ({ ...p, theatreScreenOn: Boolean(patch.isOn) }));
      }
      if (deviceId === 'kit_cooktop' && patch.isOn !== undefined) {
        setLiving((p) => ({ ...p, stoveOn: Boolean(patch.isOn) }));
      }
      if (deviceId === 'gb_tap' && patch.isOn !== undefined) {
        setLiving((p) => ({ ...p, tapOn: Boolean(patch.isOn) }));
      }
      if (deviceId === 'gb_shower' && patch.isOn !== undefined) {
        setLiving((p) => ({ ...p, showerOn: Boolean(patch.isOn) }));
      }
      if (deviceId === 'gb_exhaust' && patch.isOn !== undefined) {
        setLiving((p) => ({ ...p, exhaustOn: Boolean(patch.isOn) }));
      }
      if (deviceId === 'utl_pump' && patch.isOn !== undefined) {
        setWater((p) => ({ ...p, pumpRunning: Boolean(patch.isOn) }));
      }

      if (target.type === 'door' || target.type === 'garage_door') {
        playDoorSound(soundEnabled, Boolean(patch.isOn ?? !target.isOn));
      } else {
        playSoftClick(soundEnabled, patch.isOn === false ? 420 : 680);
      }

      forwardLiveCommandIfNeeded(deviceId, patch);
    },
    [devices, canAccessDevice, activeMember.name, activeMember.role, soundEnabled, showToast, forwardLiveCommandIfNeeded]
  );

  const toggleDevice = useCallback(
    (deviceId: string) => {
      const target = devices.find((d) => d.id === deviceId);
      if (!target) return;
      const nextOn = !target.isOn;
      const patch: Partial<SmartDevice> = { isOn: nextOn };
      if (target.type === 'curtain') patch.level = nextOn ? 100 : 0;
      if (target.type === 'door' || target.type === 'garage_door') patch.level = nextOn ? 100 : 0;
      if ((target.type === 'light' || target.type === 'rgb_light') && nextOn && (target.level ?? 0) === 0) {
        patch.level = 85;
      }
      updateDevice(deviceId, patch);
      addActivity(nextOn ? 'Switched ON' : 'Switched OFF', target.name);

      if (target.type === 'lock') {
        pushSecurityEvent({
          type: 'lock',
          severity: nextOn ? 'info' : 'warning',
          title: `${target.name} ${nextOn ? 'locked' : 'unlocked'}`,
          location: 'Grand Entrance',
          source: operatingMode === 'LIVE' ? 'live' : 'virtual',
        });
      }
    },
    [devices, updateDevice, addActivity, pushSecurityEvent, operatingMode]
  );

  const toggleRoomLights = useCallback(
    (roomId: string, on: boolean) => {
      setDevices((prev) =>
        prev.map((d) => {
          if (d.roomId !== roomId) return d;
          if (d.type !== 'light' && d.type !== 'rgb_light') return d;
          if (!canAccessDevice(d)) return d;
          const next = { ...d, isOn: on, level: on ? Math.max(d.level ?? 85, 70) : d.level, lastUpdated: new Date().toISOString() };
          next.currentWatts = computeDeviceWatts(next);
          return next;
        })
      );
      playSoftClick(soundEnabled, on ? 720 : 420);
      addActivity(on ? 'Room lights ON' : 'Room lights OFF', roomId.replace(/_/g, ' '));
    },
    [canAccessDevice, soundEnabled, addActivity]
  );

  const toggleFloorLights = useCallback(
    (floorId: FloorId, on: boolean) => {
      setDevices((prev) =>
        prev.map((d) => {
          if (d.floorId !== floorId) return d;
          if (d.type !== 'light' && d.type !== 'rgb_light') return d;
          if (!canAccessDevice(d)) return d;
          const next = { ...d, isOn: on, lastUpdated: new Date().toISOString() };
          next.currentWatts = computeDeviceWatts(next);
          return next;
        })
      );
      playSoftClick(soundEnabled, on ? 760 : 390);
      addActivity(`${floorId} floor lights ${on ? 'ON' : 'OFF'}`, 'Floor control');
    },
    [canAccessDevice, soundEnabled, addActivity]
  );

  const toggleAllLights = useCallback(
    (on: boolean) => {
      setDevices((prev) =>
        prev.map((d) => {
          if (d.type !== 'light' && d.type !== 'rgb_light') return d;
          if (!canAccessDevice(d)) return d;
          const next = { ...d, isOn: on, lastUpdated: new Date().toISOString() };
          next.currentWatts = computeDeviceWatts(next);
          return next;
        })
      );
      playSceneChime(soundEnabled);
      addActivity(`All-house lights ${on ? 'ON' : 'OFF'}`, 'Entire Villa');
      showToast(`All authorized lights turned ${on ? 'ON' : 'OFF'}`, 'info');
    },
    [canAccessDevice, soundEnabled, addActivity, showToast]
  );

  const activateScene = useCallback(
    (sceneId: string) => {
      const scene = scenes.find((s) => s.id === sceneId);
      if (!scene) return;
      setActiveSceneId(sceneId);
      setDevices((prev) =>
        prev.map((d) => {
          let next = d;
          for (const action of scene.actions) {
            const matchId = action.deviceId && action.deviceId === d.id;
            const matchRoom = action.roomId && action.roomId === d.roomId;
            const matchType = action.deviceType && action.deviceType === d.type;
            if (matchId || (action.roomId && matchRoom && (!action.deviceType || matchType)) || (!action.deviceId && !action.roomId && matchType)) {
              next = {
                ...next,
                ...(action.isOn !== undefined ? { isOn: action.isOn } : {}),
                ...(action.level !== undefined ? { level: action.level } : {}),
                ...(action.color !== undefined ? { color: action.color } : {}),
                ...(action.temperature !== undefined ? { temperature: action.temperature } : {}),
                ...(action.mode !== undefined ? { mode: action.mode } : {}),
                lastUpdated: new Date().toISOString(),
              };
              next.currentWatts = computeDeviceWatts(next);
            }
          }
          return next;
        })
      );
      if (sceneId === 'away_mode') setAwayModeArmedState(true);
      if (sceneId === 'welcome_home' || sceneId === 'good_morning') setAwayModeArmedState(false);
      playSceneChime(soundEnabled);
      addActivity('Activated scene', scene.name);
      showToast(`Scene activated: ${scene.name}`, 'success');
    },
    [scenes, soundEnabled, addActivity, showToast]
  );

  const updateScene = useCallback((sceneId: string, patch: Partial<AutomationScene>) => {
    setScenes((prev) => prev.map((s) => (s.id === sceneId ? { ...s, ...patch } : s)));
  }, []);

  const toggleIntelligentMode = useCallback(
    (modeId: IntelligentModeConfig['id']) => {
      setIntelligentModes((prev) =>
        prev.map((m) => (m.id === modeId ? { ...m, enabled: !m.enabled } : m))
      );
      playSoftClick(soundEnabled, 600);
    },
    [soundEnabled]
  );

  const updateIntelligentModeThreshold = useCallback(
    (modeId: IntelligentModeConfig['id'], value: number) => {
      setIntelligentModes((prev) =>
        prev.map((m) => (m.id === modeId ? { ...m, thresholdValue: value } : m))
      );
    },
    []
  );

  const setEnvironment = useCallback((patch: Partial<EnvironmentState>) => {
    setEnvironmentState((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleWaterPump = useCallback(() => {
    setWater((prev) => {
      const next = !prev.pumpRunning;
      setDevices((dPrev) =>
        dPrev.map((d) =>
          d.id === 'utl_pump'
            ? { ...d, isOn: next, currentWatts: next ? d.wattage : 0, sensorValue: next ? 'Pumping' : 'Auto Standby' }
            : d
        )
      );
      playSoftClick(soundEnabled, next ? 540 : 380);
      addActivity(next ? 'Started water pump' : 'Stopped water pump', 'Main Water Transfer Pump');
      return { ...prev, pumpRunning: next };
    });
  }, [soundEnabled, addActivity]);

  const updateWaterSettings = useCallback((patch: Partial<WaterSystemState>) => {
    setWater((prev) => ({ ...prev, ...patch }));
  }, []);

  const setAwayModeArmed = useCallback(
    (armed: boolean) => {
      setAwayModeArmedState(armed);
      pushSecurityEvent({
        type: 'system',
        severity: armed ? 'warning' : 'info',
        title: armed ? 'Security Away Mode armed' : 'Security disarmed',
        location: 'Entire Villa',
        source: 'virtual',
      });
      showToast(armed ? 'Away Mode armed across all perimeter sensors' : 'Security disarmed', armed ? 'warning' : 'info');
    },
    [pushSecurityEvent, showToast]
  );

  const setLivingAction = useCallback((patch: Partial<LivingInteractionState>) => {
    setLiving((prev) => ({ ...prev, ...patch }));
  }, []);

  const performLivingInteraction = useCallback(
    (actionId: string) => {
      if (actionId === 'toggle_fridge') {
        setLiving((p) => {
          const next = !p.fridgeOpen;
          playDoorSound(soundEnabled, next);
          showToast(next ? 'Smart refrigerator door opened (4°C)' : 'Refrigerator door closed');
          return { ...p, fridgeOpen: next };
        });
      } else if (actionId === 'toggle_cabinet') {
        setLiving((p) => {
          const next = !p.cabinetOpen;
          playDoorSound(soundEnabled, next);
          showToast(next ? 'Kitchen upper cabinets opened' : 'Kitchen cabinets closed');
          return { ...p, cabinetOpen: next };
        });
      } else if (actionId === 'toggle_stove') {
        toggleDevice('kit_cooktop');
      } else if (actionId === 'toggle_tv') {
        toggleDevice('liv_tv');
      } else if (actionId === 'toggle_projector') {
        toggleDevice('ht_projector');
      } else if (actionId === 'toggle_tap') {
        toggleDevice('gb_tap');
      } else if (actionId === 'toggle_shower') {
        toggleDevice('gb_shower');
      } else if (actionId === 'toggle_exhaust') {
        toggleDevice('gb_exhaust');
      } else if (actionId === 'toggle_garage') {
        toggleDevice('gar_door');
      } else if (actionId === 'toggle_main_door') {
        toggleDevice('ent_main_door');
      } else if (actionId === 'toggle_guest_door') {
        toggleDevice('gst_door');
      } else if (actionId === 'toggle_master_door') {
        toggleDevice('mst_door');
      } else if (actionId === 'sit_sofa') {
        setLiving((p) => {
          const standing = p.posture === 'sitting_sofa';
          showToast(standing ? 'Stood up from living room sofa' : 'Sitting on living room sofa');
          return { ...p, posture: standing ? 'standing' : 'sitting_sofa', activeLabel: standing ? null : 'Living Room Sofa' };
        });
      } else if (actionId === 'lie_bed') {
        setLiving((p) => {
          const standing = p.posture === 'lying_bed';
          showToast(standing ? 'Woke up and stood beside the bed' : 'Resting on the platform bed');
          return { ...p, posture: standing ? 'standing' : 'lying_bed', activeLabel: standing ? null : 'Bedside Rest' };
        });
      } else if (actionId === 'sleep_cycle') {
        setEnvironmentState((prev) => ({ ...prev, timeOfDay: 7.0 }));
        activateScene('good_morning');
        setLiving((p) => ({ ...p, posture: 'standing', activeLabel: null }));
        showToast('Good morning! Time advanced to 07:00 sunrise.', 'success');
      } else if (actionId === 'enter_pool') {
        setLiving((p) => {
          const exit = p.posture === 'in_pool';
          showToast(exit ? 'Stepped out onto pool teak deck' : 'Entered the infinity swimming pool');
          return { ...p, posture: exit ? 'standing' : 'in_pool', activeLabel: exit ? null : 'Infinity Pool' };
        });
      } else if (actionId === 'sit_outdoor') {
        setLiving((p) => {
          const exit = p.posture === 'sitting_outdoor';
          showToast(exit ? 'Stood up from outdoor lounge' : 'Relaxing in the outdoor lounge');
          return { ...p, posture: exit ? 'standing' : 'sitting_outdoor', activeLabel: exit ? null : 'Outdoor Lounge' };
        });
      }
    },
    [soundEnabled, showToast, toggleDevice, activateScene]
  );

  const updateEnergySettings = useCallback((patch: Partial<EnergyState>) => {
    setEnergy((prev) => ({ ...prev, ...patch }));
  }, []);

  const setOperatingMode = useCallback(
    (mode: OperatingMode) => {
      setOperatingModeState(mode);
      if (mode === 'LIVE' && !hardware.homeAssistantConfigured && !hardware.mqttConfigured) {
        showToast(
          'Live Mode selected. No hardware credentials are configured on server — commands remain unconfirmed until connected.',
          'warning'
        );
      } else {
        showToast(`Switched operating mode to ${mode}`, 'info');
      }
    },
    [hardware.homeAssistantConfigured, hardware.mqttConfigured, showToast]
  );

  const switchMember = useCallback(
    (memberId: string) => {
      const target = familyMembers.find((m) => m.id === memberId);
      if (!target) return;
      setActiveMemberId(memberId);
      showToast(`Signed in as ${target.name} (${target.role})`);
    },
    [familyMembers, showToast]
  );

  const resetAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setDevices(createInitialDevices());
    setScenes(INITIAL_SCENES);
    setIntelligentModes(INITIAL_INTELLIGENT_MODES);
    setSecurityEvents(INITIAL_SECURITY_EVENTS);
    setEnvironmentState({
      timeOfDay: 18.6,
      autoCycle: false,
      weather: 'clear',
      windStrength: 0.35,
      outdoorTempC: 24,
      outdoorHumidity: 54,
      indoorAvgTempC: 22.4,
      indoorAvgHumidity: 47,
      weatherSource: 'simulated',
    });
    showToast('Villa state reset to factory defaults', 'info');
  }, [showToast]);

  const value: SmartHomeContextValue = {
    devices,
    scenes,
    intelligentModes,
    securityEvents,
    familyMembers,
    activeMember,
    activityLog,
    operatingMode,
    graphicsQuality,
    soundEnabled,
    water,
    energy,
    environment,
    living,
    hardware,
    awayModeArmed,
    activeSceneId,
    toast,
    totalPowerKw,
    onlineCount,
    offlineCount,
    setOperatingMode,
    setGraphicsQuality,
    setSoundEnabled,
    switchMember,
    toggleDevice,
    updateDevice,
    toggleRoomLights,
    toggleFloorLights,
    toggleAllLights,
    activateScene,
    updateScene,
    toggleIntelligentMode,
    updateIntelligentModeThreshold,
    setEnvironment,
    toggleWaterPump,
    updateWaterSettings,
    setAwayModeArmed,
    setLivingAction,
    performLivingInteraction,
    updateEnergySettings,
    resetAllData,
    showToast,
    canAccessDevice,
  };

  return <SmartHomeContext.Provider value={value}>{children}</SmartHomeContext.Provider>;
};

export function useSmartHome() {
  const ctx = useContext(SmartHomeContext);
  if (!ctx) throw new Error('useSmartHome must be used within SmartHomeProvider');
  return ctx;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  member: 'Family Member',
  guest: 'Guest',
};
