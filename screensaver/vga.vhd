----------------------------------------------------------------------------------
-- Company: University of Connecticut
-- Engineer: Erik
-- Module Name:    vga - Behavioral 
-- Project Name:
-- Target Devices: Digilent Nexys2 - Spartan 3E 500k
-- Tool versions: Xilinx ISE 12.2
-- Description: 
--	  Top-level VGA core.  Divides a 50 MHz clock by 2 and holds the vga synchronization core.
-- Dependencies: 
--   vga_sync.vhd
-- Revision: 
-- Revision 0.01 - File Created
-- Additional Comments: 
--
----------------------------------------------------------------------------------
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;
use ieee.std_logic_unsigned.all;
use ieee.std_logic_arith.all;

-- Uncomment the following library declaration if using
-- arithmetic functions with Signed or Unsigned values
--use IEEE.NUMERIC_STD.ALL;

-- Uncomment the following library declaration if instantiating
-- any Xilinx primitives in this code.
--library UNISIM;
--use UNISIM.VComponents.all;

entity vga is
	Port (	clk : in std_logic;									-- 50 MHz clock input.
				vgaClk : in std_logic;
				reset : in std_logic;								-- Reset input.
			--	led : out std_logic_vector(7 downto 0);
			--	color : in std_logic_vector(7 downto 0);		-- Color input.
				spriteAddress : out std_logic_vector(15 downto 0);
				spriteData : in std_logic_vector(7 downto 0);
				vgaRed : out std_logic_vector(3 downto 1);	-- VGA RED 3-bit output.
				vgaGreen : out std_logic_vector(3 downto 1);	-- VGA GREEN 3-bit output.
				vgaBlue : out std_logic_vector(3 downto 2);	-- VGA BLUE 2-bit output.
				Hsync : out std_logic;								-- VGA H-Sync output.
				Vsync : out std_logic								-- VGA V-Sync output.
			);
end vga;

architecture Behavioral of vga is
-- Components
	-- Synchro Core
	component vga_sync port (	clk	: in std_logic;
										reset : in std_logic;
										HSync : out std_logic;					
										VSync : out std_logic;				
										HCount : out std_logic_vector(10 downto 0);	
										VCount : out std_logic_vector(10 downto 0);
										vidActive : out std_logic
									);
	end component;
	
-- Constants
	constant spriteWidth : integer := 200;
	constant spriteHeight : integer := 175;
	--constant startX, startY : std_logic_vector(9 downto 0) := "0000000000"; --"1001000001";
	--constant HBP : std_logic_vector(9 downto 0) := "0000110000"; -- 48
	--constant VBP : std_logic_vector(9 downto 0) := "0000011101"; -- 29

-- Signals
	signal hCount, vCount : std_logic_vector(10 downto 0);
	signal doVideo, doSprite : std_logic;
	signal xAddr, yAddr : std_logic_vector(16 downto 0);
	signal startX, startY : std_logic_vector(9 downto 0);
	signal xPixels, yPixels : std_logic_vector(9 downto 0);
	signal background : std_logic_vector(7 downto 0);
	signal bClk : std_logic;
	
begin
	-- Instantiate the synchronization core
	uSync : vga_sync port map ( vgaClk, reset, Hsync, Vsync, hCount, vCount, doVideo );
	uBounceClock : entity work.bounce_clock port map ( clk, reset, bClk );
	
	-- Calculate the sprite active region
	doSprite <= '1' when ((hCount >= startX) and (hCount < startX + spriteWidth)) and ((vCount >= startY) and (vCount < startY + spriteHeight)) else '0';
	
	xPixels <= hCount - startX;
	yPixels <= vCount - startY;
	
	-- yAddr := yPixels * 200
	-- xAddr := yAddr + xPixels
	-- 200 = 11001000
	--yAddr <= (yPixels & "0000000") + ('0' & yPixels & "000000") + ("00" & yPixels & "00000") + ("000" & yPixels & "0000");
	yAddr <= (yPixels & "0000000") + ('0' & yPixels & "000000") + ("0000" & yPixels & "000");
	xAddr <= yAddr + ("00000000" & xPixels);
	spriteAddress <= xAddr(15 downto 0);

	-- Set video color outputs	
	background <= x"0F" when (doVideo = '1') else (others => '0');
	vgaRed <= spriteData(7 downto 5) when doSprite = '1' else background(7 downto 5);
	vgaGreen <= spriteData(4 downto 2) when doSprite = '1' else background(4 downto 2);
	vgaBlue <= spriteData(1 downto 0) when doSprite = '1' else background(1 downto 0);
	
--	startX <= "0001111100";
--	startY <= "0001111100";
	
	-- Bounce the picture around
	bounce : process ( bClk, reset)
		constant yMax : integer := 480 - spriteHeight;
		constant xMax : integer := 640 - spriteWidth;
		variable X, Y : std_logic_vector(9 downto 0);
		variable dX : std_logic_vector(9 downto 0) := "0000000001";
		variable dY : std_logic_vector(9 downto 0) := "1111111111";
	begin
		if (reset = '1') then
			--X := "00" & x"50"; -- 80
			X := (others => '0');
			Y := (others => '0');
			--Y := "00" & x"8C"; -- 140
			--dX := "00" & x"01"; -- +1
			--dY := "11" & x"FF"; -- -1
			dX := "0000000001";
			dY := "1111111111";
		elsif (rising_edge(bClk)) then
			X := X + dX;
			Y := Y + dY;
			
			-- If hit the left or right, reverse direction.
			if (X < 0 or X >= xMax) then
				dX := 0 - dX;
			end if;
			
			-- If hit the bottom or top, reverse direction.
			if (Y < 0 or Y >= yMax) then
				dY := 0 - dY;
			end if;
		end if;
		
		startX <= X;
		startY <= Y;
	end process;
	
end Behavioral;

