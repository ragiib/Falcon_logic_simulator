import { buildExampleCircuit, circuitFromTemplate } from './exampleBuilder';
import type { Circuit } from './types';

export type ExampleCategory = 'Gates' | 'Combinational' | 'Sequential' | 'Counters';

export interface ExampleDefinition {
  id: string;
  name: string;
  category: ExampleCategory;
  description: string;
  hint: string;
  circuit: Circuit;
}

export const examples: readonly ExampleDefinition[] = [
  {
    id: 'basicGates',
    name: 'Basic gates',
    category: 'Gates',
    description: 'Compares AND, OR, and XOR outputs side by side from two input switches.',
    hint: 'Click the switches and compare the three LEDs.',
    circuit: buildExampleCircuit('Basic gates', (b) =>
      b
        .add('sw_a', 'inputSwitch', 0, 48, undefined, 'A')
        .add('sw_b', 'inputSwitch', 0, 176, undefined, 'B')
        .add('and1', 'and', 192, 0)
        .add('or1', 'or', 192, 112)
        .add('xor1', 'xor', 192, 224)
        .add('led_and', 'outputLed', 384, 0, undefined, 'A AND B')
        .add('led_or', 'outputLed', 384, 112, undefined, 'A OR B')
        .add('led_xor', 'outputLed', 384, 224, undefined, 'A XOR B')
        .wire('sw_a.out', 'and1.in0')
        .wire('sw_b.out', 'and1.in1')
        .wire('sw_a.out', 'or1.in0')
        .wire('sw_b.out', 'or1.in1')
        .wire('sw_a.out', 'xor1.in0')
        .wire('sw_b.out', 'xor1.in1')
        .wire('and1.out', 'led_and.in')
        .wire('or1.out', 'led_or.in')
        .wire('xor1.out', 'led_xor.in'),
    ),
  },
  {
    id: 'nandUniversal',
    name: 'NAND is universal',
    category: 'Gates',
    description: 'Builds NOT, AND, and OR functions using only 2-input NAND gates.',
    hint: 'Everything here is made of NAND gates only.',
    circuit: buildExampleCircuit('NAND is universal', (b) =>
      b
        .add('sw_a', 'inputSwitch', 0, 48, undefined, 'A')
        .add('sw_b', 'inputSwitch', 0, 272, undefined, 'B')
        .add('nand_not', 'nand', 192, 0)
        .add('nand_and1', 'nand', 192, 112)
        .add('nand_and2', 'nand', 384, 112)
        .add('nand_or_a', 'nand', 192, 224)
        .add('nand_or_b', 'nand', 192, 320)
        .add('nand_or', 'nand', 384, 272)
        .add('led_not', 'outputLed', 576, 0, undefined, 'NOT A')
        .add('led_and', 'outputLed', 576, 112, undefined, 'A AND B')
        .add('led_or', 'outputLed', 576, 272, undefined, 'A OR B')
        .wire('sw_a.out', 'nand_not.in0')
        .wire('sw_a.out', 'nand_not.in1')
        .wire('nand_not.out', 'led_not.in')
        .wire('sw_a.out', 'nand_and1.in0')
        .wire('sw_b.out', 'nand_and1.in1')
        .wire('nand_and1.out', 'nand_and2.in0')
        .wire('nand_and1.out', 'nand_and2.in1')
        .wire('nand_and2.out', 'led_and.in')
        .wire('sw_a.out', 'nand_or_a.in0')
        .wire('sw_a.out', 'nand_or_a.in1')
        .wire('sw_b.out', 'nand_or_b.in0')
        .wire('sw_b.out', 'nand_or_b.in1')
        .wire('nand_or_a.out', 'nand_or.in0')
        .wire('nand_or_b.out', 'nand_or.in1')
        .wire('nand_or.out', 'led_or.in'),
    ),
  },
  {
    id: 'halfAdder',
    name: 'Half adder',
    category: 'Combinational',
    description: 'Adds two single-bit inputs to produce a Sum and Carry output.',
    hint: 'Open the Truth Table tab and click Generate to verify Sum and Carry.',
    circuit: circuitFromTemplate('halfAdder', 'Half adder'),
  },
  {
    id: 'fullAdder',
    name: 'Full adder',
    category: 'Combinational',
    description: 'Adds two bits plus a carry-in to produce Sum and Carry-out.',
    hint: 'Toggle any combination of A, B, and Cin to inspect binary addition.',
    circuit: circuitFromTemplate('fullAdder', 'Full adder'),
  },
  {
    id: 'mux4',
    name: '4:1 multiplexer',
    category: 'Combinational',
    description: 'Routes one of four data inputs (D0–D3) to output Y based on S1 S0.',
    hint: 'Change S1 S0 to choose which D reaches Y.',
    circuit: buildExampleCircuit('4:1 multiplexer', (b) =>
      b
        .add('sw_d0', 'inputSwitch', 0, 0, undefined, 'D0')
        .add('sw_d1', 'inputSwitch', 0, 80, undefined, 'D1')
        .add('sw_d2', 'inputSwitch', 0, 160, undefined, 'D2')
        .add('sw_d3', 'inputSwitch', 0, 240, undefined, 'D3')
        .add('sw_s0', 'inputSwitch', 0, 336, undefined, 'S0')
        .add('sw_s1', 'inputSwitch', 0, 416, undefined, 'S1')
        .add('mux1', 'mux', 208, 128, { selectBits: 2 })
        .add('led_y', 'outputLed', 416, 176, undefined, 'Y')
        .wire('sw_d0.out', 'mux1.d0')
        .wire('sw_d1.out', 'mux1.d1')
        .wire('sw_d2.out', 'mux1.d2')
        .wire('sw_d3.out', 'mux1.d3')
        .wire('sw_s0.out', 'mux1.s0')
        .wire('sw_s1.out', 'mux1.s1')
        .wire('mux1.y', 'led_y.in'),
    ),
  },
  {
    id: 'decoder24',
    name: '2-to-4 decoder',
    category: 'Combinational',
    description: 'Decodes a 2-bit address (A1 A0) into four one-hot output lines.',
    hint: 'Exactly one output is on for each input.',
    circuit: buildExampleCircuit('2-to-4 decoder', (b) =>
      b
        .add('sw_a0', 'inputSwitch', 0, 64, undefined, 'A0')
        .add('sw_a1', 'inputSwitch', 0, 160, undefined, 'A1')
        .add('dec1', 'decoder', 192, 64, { bits: 2 })
        .add('led_y0', 'outputLed', 384, 0, undefined, 'Y0')
        .add('led_y1', 'outputLed', 384, 80, undefined, 'Y1')
        .add('led_y2', 'outputLed', 384, 160, undefined, 'Y2')
        .add('led_y3', 'outputLed', 384, 240, undefined, 'Y3')
        .wire('sw_a0.out', 'dec1.a0')
        .wire('sw_a1.out', 'dec1.a1')
        .wire('dec1.y0', 'led_y0.in')
        .wire('dec1.y1', 'led_y1.in')
        .wire('dec1.y2', 'led_y2.in')
        .wire('dec1.y3', 'led_y3.in'),
    ),
  },
  {
    id: 'comparator2',
    name: '2-bit comparator',
    category: 'Combinational',
    description: 'Compares two 2-bit unsigned numbers A (A1 A0) and B (B1 B0).',
    hint: 'Adjust A and B switches to observe A>B, A=B, and A<B.',
    circuit: buildExampleCircuit('2-bit comparator', (b) =>
      b
        .add('sw_a0', 'inputSwitch', 0, 0, undefined, 'A0')
        .add('sw_a1', 'inputSwitch', 0, 80, undefined, 'A1')
        .add('sw_b0', 'inputSwitch', 0, 176, undefined, 'B0')
        .add('sw_b1', 'inputSwitch', 0, 256, undefined, 'B1')
        .add('cmp1', 'comparator', 208, 80, { bits: 2 })
        .add('led_gt', 'outputLed', 416, 16, undefined, 'A>B')
        .add('led_eq', 'outputLed', 416, 112, undefined, 'A=B')
        .add('led_lt', 'outputLed', 416, 208, undefined, 'A<B')
        .wire('sw_a0.out', 'cmp1.a0')
        .wire('sw_a1.out', 'cmp1.a1')
        .wire('sw_b0.out', 'cmp1.b0')
        .wire('sw_b1.out', 'cmp1.b1')
        .wire('cmp1.gt', 'led_gt.in')
        .wire('cmp1.eq', 'led_eq.in')
        .wire('cmp1.lt', 'led_lt.in'),
    ),
  },
  {
    id: 'srLatch',
    name: 'SR latch from NOR gates',
    category: 'Sequential',
    description: 'A 1-bit cross-coupled NOR memory latch with Set and Reset inputs.',
    hint: 'Press S to set, R to reset, release both to remember.',
    circuit: buildExampleCircuit('SR latch from NOR gates', (b) =>
      b
        .add('sw_r', 'inputSwitch', 0, 0, { value: false }, 'R')
        .add('sw_s', 'inputSwitch', 0, 128, { value: true }, 'S')
        .add('nor1', 'nor', 192, 0)
        .add('nor2', 'nor', 192, 128)
        .add('led_q', 'outputLed', 384, 0, undefined, 'Q')
        .add('led_qbar', 'outputLed', 384, 128, undefined, 'Qbar')
        .wire('sw_r.out', 'nor1.in0')
        .wire('nor2.out', 'nor1.in1')
        .wire('sw_s.out', 'nor2.in0')
        .wire('nor1.out', 'nor2.in1')
        .wire('nor1.out', 'led_q.in')
        .wire('nor2.out', 'led_qbar.in'),
    ),
  },
  {
    id: 'dFlipFlop',
    name: 'D flip-flop',
    category: 'Sequential',
    description: 'Edge-triggered D flip-flop capturing input D on the rising clock edge.',
    hint: 'Set D, then toggle the clock from 0 to 1: Q copies D only on the rising edge.',
    circuit: buildExampleCircuit('D flip-flop', (b) =>
      b
        .add('sw_d', 'inputSwitch', 0, 0, { value: false }, 'D')
        .add('clk1', 'clock', 0, 112, { value: false }, 'CLK')
        .add('dff1', 'dff', 192, 32)
        .add('led_q', 'outputLed', 384, 0, undefined, 'Q')
        .add('led_qn', 'outputLed', 384, 112, undefined, '/Q')
        .wire('sw_d.out', 'dff1.d')
        .wire('clk1.out', 'dff1.clk')
        .wire('dff1.q', 'led_q.in')
        .wire('dff1.qn', 'led_qn.in'),
    ),
  },
  {
    id: 'toggleFf',
    name: 'Toggle flip-flop (divide by 2)',
    category: 'Sequential',
    description: 'T flip-flop configured to divide the input clock frequency by two.',
    hint: 'Turn on Auto clock: Q flips once per clock pulse.',
    circuit: buildExampleCircuit('Toggle flip-flop (divide by 2)', (b) =>
      b
        .add('sw_t', 'inputSwitch', 0, 0, { value: true }, 'T')
        .add('clk1', 'clock', 0, 112, { value: false }, 'CLK')
        .add('tff1', 'tff', 192, 32)
        .add('led_q', 'outputLed', 384, 32, undefined, 'Q')
        .add('led_clk', 'outputLed', 384, 144, undefined, 'CLK')
        .wire('sw_t.out', 'tff1.t')
        .wire('clk1.out', 'tff1.clk')
        .wire('tff1.q', 'led_q.in')
        .wire('clk1.out', 'led_clk.in'),
    ),
  },
  {
    id: 'counter4',
    name: '4-bit counter',
    category: 'Counters',
    description: 'Counts upward in binary from 0 to 15 on each rising clock edge.',
    hint: 'Turn on Auto clock and watch the binary count.',
    circuit: buildExampleCircuit('4-bit counter', (b) =>
      b
        .add('clk1', 'clock', 0, 96, { value: false }, 'CLK')
        .add('ctr1', 'counter', 192, 64, { bits: 4 })
        .add('led_q0', 'outputLed', 384, 0, undefined, 'Q0 (LSB)')
        .add('led_q1', 'outputLed', 384, 80, undefined, 'Q1')
        .add('led_q2', 'outputLed', 384, 160, undefined, 'Q2')
        .add('led_q3', 'outputLed', 384, 240, undefined, 'Q3')
        .wire('clk1.out', 'ctr1.clk')
        .wire('ctr1.q0', 'led_q0.in')
        .wire('ctr1.q1', 'led_q1.in')
        .wire('ctr1.q2', 'led_q2.in')
        .wire('ctr1.q3', 'led_q3.in'),
    ),
  },
  {
    id: 'shift4',
    name: '4-bit shift register',
    category: 'Counters',
    description: 'Shifts serial input bit SI through four stages Q0–Q3 on each clock edge.',
    hint: 'Set SI=1 for one clock pulse, then SI=0: the 1 travels through the LEDs.',
    circuit: buildExampleCircuit('4-bit shift register', (b) =>
      b
        .add('sw_si', 'inputSwitch', 0, 32, { value: false }, 'SI')
        .add('clk1', 'clock', 0, 144, { value: false }, 'CLK')
        .add('sr1', 'shiftRegister', 192, 64, { bits: 4 })
        .add('led_q0', 'outputLed', 384, 0, undefined, 'Q0')
        .add('led_q1', 'outputLed', 384, 80, undefined, 'Q1')
        .add('led_q2', 'outputLed', 384, 160, undefined, 'Q2')
        .add('led_q3', 'outputLed', 384, 240, undefined, 'Q3')
        .wire('sw_si.out', 'sr1.si')
        .wire('clk1.out', 'sr1.clk')
        .wire('sr1.q0', 'led_q0.in')
        .wire('sr1.q1', 'led_q1.in')
        .wire('sr1.q2', 'led_q2.in')
        .wire('sr1.q3', 'led_q3.in'),
    ),
  },
];

export function getExample(id: string): ExampleDefinition | undefined {
  return examples.find((e) => e.id === id);
}
