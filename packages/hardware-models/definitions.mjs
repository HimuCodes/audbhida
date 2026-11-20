export const hardwareDefinitions = {
  cablescope: {name:'CableScope',motion:{pieces:{nucleo:-7,tdr:23},scale:4.25,elevation:37,flow:'reflection'},
    descriptions:['The Nucleo and custom TDR board, assembled.','The TDR shield lifts above the STM32 base.','An illustrative pulse travels down the cable and reflects from a fault.'],
    readout:'4.72 m · illustrative open fault',detail:'47.2 ns round trip · v = 2 × 10⁸ m/s'},
  'privacy-pi': {name:'Privacy Pi',motion:{pieces:{board:0,cooler:16},scale:3.8,elevation:37,flow:'network'},
    descriptions:['The Raspberry Pi 5 board, assembled.','The cooling fins lift to reveal the processor.','Illustrative DNS requests enter the Ethernet interface and filtered replies leave.'],
    readout:'Pi-hole + Unbound',detail:'Illustrative DNS flow; application routes are separate.'},
  'slipper-zero': {name:'Slipper Zero',motion:{pieces:{board:0,module:18},scale:7.3,elevation:37,flow:'radio'},
    descriptions:['The supplied ESP32-C6 reference board, assembled.','The processor module lifts above the board.','Illustrative RF arcs show wireless observation; there is no live capture.'],
    readout:'2.4 GHz · illustrative RF',detail:'ESP32-C6 hardware reference; original research firmware is separate.'},
};
