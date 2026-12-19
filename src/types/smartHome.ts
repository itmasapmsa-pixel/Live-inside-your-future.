export type FloorId = 'ground' | 'first' | 'second';

export type OperatingMode = 'DEMO' | 'VIRTUAL' | 'LIVE';

export type WeatherCondition = 'clear' | 'cloudy' | 'rain';

export type UserRole = 'admin' | 'member' | 'guest';

export type GraphicsQuality = 'high' | 'balanced' | 'performance';

export type NavSection =
  | 'home'
  | 'enter-villa'
  | 'explore-3d'
  | 'dashboard'
  | 'rooms'
  | 'energy'
  | 'security'
  | 'automation'
  | 'water'
  | 'devices'
  | 'family'
  | 'settings';

export type DeviceType =
  | 'light'
  | 'rgb_light'
  | 'fan'
  | 'ac'
  | 'curtain'
  | 'door'
  | 'garage_door'
  | 'lock'
  | 'tv'
  | 'appliance'
  | 'water_fixture'
  | 'sensor'
  | 'camera'
  | 'pump'
  | 'geyser'
  | 'solar';

export type ConnectionState = 'online' | 'offline' | 'pending' | 'unconfigured';

export type DeviceProtocol = 'virtual' | 'home_assistant' | 'mqtt' | 'zigbee' | 'matter' | 'wifi';

export interface SmartDevice {
  id: string;
  name: string;
  roomId: string;
  floorId: FloorId;
  type: DeviceType;
  protocol: DeviceProtocol;
  isOn: boolean;
  /** 0 - 100 for lights (brightness), curtains (open %), fans (speed tier mapped), water fixtures */
  level?: number;
  /** Hex color for RGB compatible lights */
  color?: string;
  /** Temperature setpoint (°C) for AC / geyser */
  temperature?: number;
  /** AC mode */
  mode?: 'cool' | 'eco' | 'fan' | 'dry' | 'auto';
  /** Fan speed 0..3 */
  speed?: number;
  /** Rated power draw in Watts when active */
  wattage: number;
  /** Live measured power draw in Watts */
  currentWatts: number;
  connectionState: ConnectionState;
  hardwareSyncConfirmed: boolean;
  lastUpdated: string;
  /** Optional sensor reading string (e.g. "Motion clear", "Closed", "Occupied") */
  sensorValue?: string;
  /** Controls which roles can operate this device */
  allowedRoles: UserRole[];
}

export interface RoomDefinition {
  id: string;
  name: string;
  floorId: FloorId;
  areaSqFt: number;
  /** World bounding box in meters [xMin, xMax, zMin, zMax] */
  bounds: [number, number, number, number];
  /** Floor Y elevation in meters */
  floorY: number;
  ceilingHeight: number;
  /** Safe player spawn/teleport point [x, y, z, yawRad] */
  spawn: [number, number, number, number];
  defaultTemp: number;
  defaultHumidity: number;
  category: 'living' | 'bedroom' | 'bath' | 'utility' | 'entertainment' | 'outdoor';
  description: string;
}

export interface AutomationSceneAction {
  deviceId?: string;
  roomId?: string;
  deviceType?: DeviceType;
  isOn?: boolean;
  level?: number;
  color?: string;
  temperature?: number;
  mode?: 'cool' | 'eco' | 'fan' | 'dry' | 'auto';
}

export interface AutomationScene {
  id: string;
  name: string;
  description: string;
  schedule: string;
  enabled: boolean;
  actions: AutomationSceneAction[];
}

export interface IntelligentModeConfig {
  id: 'empty_room' | 'ac_energy' | 'daylight' | 'smart_water' | 'smart_geyser' | 'energy_alert';
  name: string;
  description: string;
  enabled: boolean;
  thresholdValue: number;
  thresholdUnit: string;
  scheduleWindow: string;
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  type: 'door' | 'motion' | 'lock' | 'visitor' | 'system' | 'energy' | 'water';
  severity: 'info' | 'warning' | 'alert';
  title: string;
  location: string;
  source: 'virtual' | 'demo' | 'live';
}

export interface FamilyMember {
  id: string;
  name: string;
  role: UserRole;
  title: string;
  email: string;
  initials: string;
  allowedFloors: FloorId[];
  canManageSecurity: boolean;
  canManageAutomation: boolean;
  canManageSettings: boolean;
  lastActive: string;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  action: string;
  target: string;
  mode: OperatingMode;
}

export interface WaterSystemState {
  overheadTankPercent: number;
  overheadCapacityLiters: number;
  undergroundTankPercent: number;
  undergroundCapacityLiters: number;
  pumpRunning: boolean;
  pumpScheduleEnabled: boolean;
  pumpScheduleWindow: string;
  overflowAlert: boolean;
  leakDetected: boolean;
  dailyConsumptionLiters: number;
}

export interface EnergyState {
  solarGenerationKw: number;
  batteryPercent: number;
  batteryCapacityKwh: number;
  gridImportKw: number;
  costPerKwh: number;
  dailyKwh: number;
  alertThresholdKw: number;
  acEnergyLimitC: number;
}

export interface EnvironmentState {
  /** 0.0 to 24.0 hours */
  timeOfDay: number;
  autoCycle: boolean;
  weather: WeatherCondition;
  windStrength: number;
  outdoorTempC: number;
  outdoorHumidity: number;
  indoorAvgTempC: number;
  indoorAvgHumidity: number;
  weatherSource: 'simulated' | 'api';
}

export interface LivingInteractionState {
  posture: 'standing' | 'sitting_sofa' | 'sitting_outdoor' | 'lying_bed' | 'in_pool';
  activeLabel: string | null;
  fridgeOpen: boolean;
  cabinetOpen: boolean;
  stoveOn: boolean;
  showerOn: boolean;
  tapOn: boolean;
  exhaustOn: boolean;
  tvOn: boolean;
  theatreScreenOn: boolean;
}

export interface HardwareConfig {
  homeAssistantConfigured: boolean;
  mqttConfigured: boolean;
  weatherApiConfigured: boolean;
  bridgeStatus: 'disconnected' | 'demo_active' | 'connected';
  lastSyncTime: string | null;
}
