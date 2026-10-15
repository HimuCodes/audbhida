use core::ptr;

// Import the memory addresses from memory.ld
unsafe extern "C" {
    static mut _sidata: u32;
    static mut _sdata: u32;
    static mut _edata: u32;
    static mut _sbss: u32;
    static mut _ebss: u32;
    static _stack_start: u32;
}

// Import main() from main.rs
unsafe extern "C" {
    fn main() -> !;
}

// 1. THE VECTOR TABLE
// We use a Union so that the first entry can be the stack pointer address,
// while the others are function pointers.
#[repr(C)]
pub union Vector {
    pub handler: unsafe extern "C" fn(),
    pub pointer: *const u32,
}

// Pointers are not Sync by default, so we must explicitly implement it
// to allow the Vector table to be a static variable.
unsafe impl Sync for Vector {}

#[unsafe(link_section = ".isr_vector")]
#[unsafe(no_mangle)]
#[used]
pub static VECTOR_TABLE: [Vector; 101] = [
    Vector { pointer: unsafe { &_stack_start } },
    Vector { handler: Reset_Handler },
    Vector { handler: NMI_Handler },
    Vector { handler: HardFault_Handler },
    Vector { handler: MemManage_Handler },
    Vector { handler: BusFault_Handler },
    Vector { handler: UsageFault_Handler },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { handler: SVCall_Handler },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { handler: PendSV_Handler },
    Vector { handler: SysTick_Handler },
    Vector { handler: WWDG_Handler },
    Vector { handler: PVD_Handler },
    Vector { handler: TAMP_STAMP_Handler },
    Vector { handler: RTC_WKUP_Handler },
    Vector { handler: FLASH_Handler },
    Vector { handler: RCC_Handler },
    Vector { handler: EXTI0_Handler },
    Vector { handler: EXTI1_Handler },
    Vector { handler: EXTI2_TSC_Handler },
    Vector { handler: EXTI3_Handler },
    Vector { handler: EXTI4_Handler },
    Vector { handler: DMA1_CH1_Handler },
    Vector { handler: DMA1_CH2_Handler },
    Vector { handler: DMA1_CH3_Handler },
    Vector { handler: DMA1_CH4_Handler },
    Vector { handler: DMA1_CH5_Handler },
    Vector { handler: DMA1_CH6_Handler },
    Vector { handler: DMA1_CH7_Handler },
    Vector { handler: ADC1_2_Handler },
    Vector { handler: USB_HP_CAN_TX_Handler },
    Vector { handler: USB_LP_CAN_RX0_Handler },
    Vector { handler: CAN_RX1_Handler },
    Vector { handler: CAN_SCE_Handler },
    Vector { handler: EXTI9_5_Handler },
    Vector { handler: TIM1_BRK_TIM15_Handler },
    Vector { handler: TIM1_UP_TIM16_Handler },
    Vector { handler: TIM1_TRG_COM_TIM17_Handler },
    Vector { handler: TIM1_CC_Handler },
    Vector { handler: TIM2_Handler },
    Vector { handler: TIM3_Handler },
    Vector { handler: TIM4_Handler },
    Vector { handler: I2C1_EV_EXTI23_Handler },
    Vector { handler: I2C1_ER_Handler },
    Vector { handler: I2C2_EV_EXTI24_Handler },
    Vector { handler: I2C2_ER_Handler },
    Vector { handler: SPI1_Handler },
    Vector { handler: SPI2_Handler },
    Vector { handler: USART1_EXTI25_Handler },
    Vector { handler: USART2_EXTI26_Handler },
    Vector { handler: USART3_EXTI28_Handler },
    Vector { handler: EXTI15_10_Handler },
    Vector { handler: RTCAlarm_Handler },
    Vector { handler: USB_WKUP_Handler },
    Vector { handler: TIM8_BRK_Handler },
    Vector { handler: TIM8_UP_Handler },
    Vector { handler: TIM8_TRG_COM_Handler },
    Vector { handler: TIM8_CC_Handler },
    Vector { handler: ADC3_Handler },
    Vector { handler: FMC_Handler },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { handler: SPI3_Handler },
    Vector { handler: UART4_EXTI34_Handler },
    Vector { handler: UART5_EXTI35_Handler },
    Vector { handler: TIM6_DACUNDER_Handler },
    Vector { handler: TIM7_Handler },
    Vector { handler: DMA2_CH1_Handler },
    Vector { handler: DMA2_CH2_Handler },
    Vector { handler: DMA2_CH3_Handler },
    Vector { handler: DMA2_CH4_Handler },
    Vector { handler: DMA2_CH5_Handler },
    Vector { handler: ADC4_Handler },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { handler: COMP123_Handler },
    Vector { handler: COMP456_Handler },
    Vector { handler: COMP7_Handler },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { handler: I2C3_EV_Handler },
    Vector { handler: I2C3_ER_Handler },
    Vector { handler: USB_HP_Handler },
    Vector { handler: USB_LP_Handler },
    Vector { handler: USB_WKUP_EXTI_Handler },
    Vector { handler: TIM20_BRK_Handler },
    Vector { handler: TIM20_UP_Handler },
    Vector { handler: TIM20_TRG_COM_Handler },
    Vector { handler: TIM20_CC_Handler },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { pointer: core::ptr::null() },
    Vector { handler: SPI4_Handler },
];

// 2. THE RESET HANDLER
#[unsafe(no_mangle)]
pub unsafe extern "C" fn Reset_Handler() {
    unsafe {
        // Copy .data from Flash to RAM
        let mut data_src = core::ptr::addr_of_mut!(_sidata) as *mut u32;
        let mut data_dest = core::ptr::addr_of_mut!(_sdata) as *mut u32;
        let data_end = core::ptr::addr_of_mut!(_edata) as *mut u32;

        while data_dest < data_end {
            ptr::write(data_dest, ptr::read(data_src));
            data_dest = data_dest.add(1);
            data_src = data_src.add(1);
        }

        // Zero out .bss in RAM
        let mut bss_dest = core::ptr::addr_of_mut!(_sbss) as *mut u32;
        let bss_end = core::ptr::addr_of_mut!(_ebss) as *mut u32;

        while bss_dest < bss_end {
            ptr::write(bss_dest, 0);
            bss_dest = bss_dest.add(1);
        }

        // Jump to main.rs
        main();
    }
}

// 3. DEFAULT HANDLERS
#[unsafe(no_mangle)]
pub extern "C" fn Default_Handler() {
    loop {}
}

#[unsafe(no_mangle)]
pub extern "C" fn NMI_Handler() { Default_Handler(); }
#[unsafe(no_mangle)]
pub extern "C" fn HardFault_Handler() { Default_Handler(); }

// External declarations for linker-provided PROVIDE handlers
unsafe extern "C" {
    fn MemManage_Handler();
    fn BusFault_Handler();
    fn UsageFault_Handler();
    fn SVCall_Handler();
    fn PendSV_Handler();
    fn SysTick_Handler();
    fn WWDG_Handler();
    fn PVD_Handler();
    fn TAMP_STAMP_Handler();
    fn RTC_WKUP_Handler();
    fn FLASH_Handler();
    fn RCC_Handler();
    fn EXTI0_Handler();
    fn EXTI1_Handler();
    fn EXTI2_TSC_Handler();
    fn EXTI3_Handler();
    fn EXTI4_Handler();
    fn DMA1_CH1_Handler();
    fn DMA1_CH2_Handler();
    fn DMA1_CH3_Handler();
    fn DMA1_CH4_Handler();
    fn DMA1_CH5_Handler();
    fn DMA1_CH6_Handler();
    fn DMA1_CH7_Handler();
    fn ADC1_2_Handler();
    fn USB_HP_CAN_TX_Handler();
    fn USB_LP_CAN_RX0_Handler();
    fn CAN_RX1_Handler();
    fn CAN_SCE_Handler();
    fn EXTI9_5_Handler();
    fn TIM1_BRK_TIM15_Handler();
    fn TIM1_UP_TIM16_Handler();
    fn TIM1_TRG_COM_TIM17_Handler();
    fn TIM1_CC_Handler();
    fn TIM2_Handler();
    fn TIM3_Handler();
    fn TIM4_Handler();
    fn I2C1_EV_EXTI23_Handler();
    fn I2C1_ER_Handler();
    fn I2C2_EV_EXTI24_Handler();
    fn I2C2_ER_Handler();
    fn SPI1_Handler();
    fn SPI2_Handler();
    fn USART1_EXTI25_Handler();
    fn USART2_EXTI26_Handler();
    fn USART3_EXTI28_Handler();
    fn EXTI15_10_Handler();
    fn RTCAlarm_Handler();
    fn USB_WKUP_Handler();
    fn TIM8_BRK_Handler();
    fn TIM8_UP_Handler();
    fn TIM8_TRG_COM_Handler();
    fn TIM8_CC_Handler();
    fn ADC3_Handler();
    fn FMC_Handler();
    fn SPI3_Handler();
    fn UART4_EXTI34_Handler();
    fn UART5_EXTI35_Handler();
    fn TIM6_DACUNDER_Handler();
    fn TIM7_Handler();
    fn DMA2_CH1_Handler();
    fn DMA2_CH2_Handler();
    fn DMA2_CH3_Handler();
    fn DMA2_CH4_Handler();
    fn DMA2_CH5_Handler();
    fn ADC4_Handler();
    fn COMP123_Handler();
    fn COMP456_Handler();
    fn COMP7_Handler();
    fn I2C3_EV_Handler();
    fn I2C3_ER_Handler();
    fn USB_HP_Handler();
    fn USB_LP_Handler();
    fn USB_WKUP_EXTI_Handler();
    fn TIM20_BRK_Handler();
    fn TIM20_UP_Handler();
    fn TIM20_TRG_COM_Handler();
    fn TIM20_CC_Handler();
    fn SPI4_Handler();
}
