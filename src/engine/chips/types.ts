import type { ParamValues } from '../types';
import type { SimWire } from '../simTypes';

export interface ChipPort {
  pinId: string;
  label: string;
  componentId: string;
}

export interface ChipInnerComponent {
  id: string;
  type: string;
  position: { x: number; y: number };
  params: ParamValues;
  label?: string;
}

export interface ChipDefinition {
  id: string;
  name: string;
  inputs: ChipPort[];
  outputs: ChipPort[];
  components: ChipInnerComponent[];
  wires: SimWire[];
}

export interface ChipSource {
  components: readonly ChipInnerComponent[];
  wires: readonly SimWire[];
}

export const CHIP_TYPE_PREFIX = 'chip:';
export const MAX_CHIP_NAME_LENGTH = 40;
export const MAX_CHIP_PORTS = 32;
