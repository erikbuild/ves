----------------------------------------------------------------------------------
-- Company: 
-- Engineer: 
-- 
-- Create Date:    15:05:10 12/13/2010 
-- Design Name: 
-- Module Name:    ScreenSaver - Behavioral 
-- Project Name: 
-- Target Devices: 
-- Tool versions: 
-- Description: 
--
-- Dependencies: 
--
-- Revision: 
-- Revision 0.01 - File Created
-- Additional Comments: 
--
----------------------------------------------------------------------------------
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;

-- Uncomment the following library declaration if using
-- arithmetic functions with Signed or Unsigned values
--use IEEE.NUMERIC_STD.ALL;

-- Uncomment the following library declaration if instantiating
-- any Xilinx primitives in this code.
--library UNISIM;
--use UNISIM.VComponents.all;

entity ScreenSaver is
	Port (	clk : in std_logic;									-- 50 MHz clock input.
				rst : in std_logic;									-- Reset Button (Button 3) input.
		--		led : out std_logic_vector(7 downto 0);
		--		an	: out std_logic_vector(3 downto 0);
		--		seg : out std_logic_vector(6 downto 0);
		--		dp	: out std_logic;
				vgaRed : out std_logic_vector(3 downto 1);	-- VGA RED 3-bit output.
				vgaGreen : out std_logic_vector(3 downto 1);	-- VGA GREEN 3-bit output.
				vgaBlue : out std_logic_vector(3 downto 2);	-- VGA BLUE 2-bit output.
				Hsync : out std_logic;								-- VGA H-Sync output.
				Vsync : out std_logic								-- VGA V-Sync output.
			);
end ScreenSaver;

architecture Behavioral of ScreenSaver is
-- Signals
	signal vgaClk : std_logic;
	signal spriteAddress : std_logic_vector(15 downto 0);
	signal spriteData : std_logic_vector(7 downto 0);
	signal reset : std_logic;
--	signal ledClk, debounceClk : std_logic;
begin
	-- Instantiate Components
	uSprite : entity work.sprite port map ( ADDRA => spriteAddress, CLKA => vgaClk, DOUTA => spriteData );
	uVGA : entity work.vga port map ( clk => clk, vgaClk => vgaClk, reset => reset, spriteData => spriteData, spriteAddress => spriteAddress, vgaRed => vgaRed, vgaGreen => vgaGreen, vgaBlue => vgaBlue, Hsync => Hsync, Vsync => Vsync );
--	u7SegClk : entity work.clock_divider port map ( clk, ledClk, debounceClk );
--	uSevenSeg : entity work.seven_seg_led_control port map ( clk => ledClk, input => spriteAddress, anode => an, cathode => seg );
	
	-- disable the decimal point
--	dp <= '1';
	
	-- VGA Clock divider process
	vgaclk_proc : process (clk, reset)
	begin
		if (reset = '1') then
			vgaClk <= '0';
		elsif (rising_edge(clk)) then
			vgaClk <= not vgaClk;
		end if;
	end process;
	
	reset <= rst;
end Behavioral;

