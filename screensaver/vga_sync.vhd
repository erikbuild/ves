----------------------------------------------------------------------------------
-- Company: University of Connecticut 
-- Engineer: Erik
-- Module Name:    vga_sync - Behavioral 
-- Project Name:
-- Target Devices: Digilent Nexys2 - Spartan 3E 500k
-- Tool versions: Xilinx ISE 12.2
-- Description: 
--  Synchronization and Timing core for VGA.  Expects a 25 MHz clock.  Outputs a horizontal and vertical timing counter for output latching.
--
--  This module could be used more generically by specifying the CONSTANTS as Generic parameters.  Even so, you can directly modify the CONSTANTS
--		and achieve different resolutions.  The RTL description is algorithmic and should function with alternate valid pixel / line values.
--    The only caveat is that the horizontal and vertical counters are std_logic_vectors and might need to be expanded if a higher resolution
--    is chosen.
-- Dependencies: 
--
-- Revision: 
-- Revision 0.01 - File Created
-- Additional Comments: 
--
-- The order of timing elements as related to the 'hCounter' and 'vCounter' were chosen as follows:
-- Horizontal:
--    | Active Video (640 pixels) | Front Porch (16 pixels) | Horizontal Sync (96 pixels) | Back Porch (48 pixels) |
-- Vertical:
--    | Active Video (490 lines)  | Front Porch (10 lines)  | Vertical Sync (2 lines)     | Back Porch (29 lines)  |
-- This was done so that the higher level core could just watch 'hCounter' from 0 to 639 for each horizontal active pixels
--    and 'vCounter' from 0 to 489 for each vertical line in the frame.
----------------------------------------------------------------------------------
library IEEE;
use IEEE.STD_LOGIC_1164.ALL;
use ieee.std_logic_unsigned.all;
use ieee.std_logic_arith.all;

-- Uncomment the following library declaration if using
-- arithmetic functions with Signed or Unsigned values
use IEEE.NUMERIC_STD.ALL;

-- Uncomment the following library declaration if instantiating
-- any Xilinx primitives in this code.
--library UNISIM;
--use UNISIM.VComponents.all;

entity vga_sync is
	Port (	clk	: in std_logic;								-- 25 MHz clock input.
				reset : in std_logic;								-- Reset input.
				HSync : out std_logic;								-- Horizontal sync output.
				VSync : out std_logic;								-- Vertical sync output.
				HCount : out std_logic_vector(10 downto 0);	-- Horizontal pixel counter output.
				VCount : out std_logic_vector(10 downto 0);	-- Vertical line counter output.
				vidActive : out std_logic							-- Outputs '1' when displaying video.
			);
end vga_sync;

architecture Behavioral of vga_sync is
-- Constants
	constant HPW : natural := 96;		-- Horizontal Sync Pulse Width (pixels)
	constant HFP : natural := 16;		-- Horizontal Sync Front Porch (pixels)
	constant HBP : natural := 48;	-- Horizontal Sync Back Porch (pixels)
	constant VPW : natural := 2;		-- Vertical Sync Pulse Width (lines)
	constant VFP : natural := 10;		-- Vertical Sync Front Porch (lines)
	constant VBP : natural := 29;		-- Vertical Sync Back Porch (lines)
	constant PAL : natural := 640;	-- Pixels "active" in Line (pixels)
	constant LAF : natural := 480;	-- Lines "active" in Frame (lines)
	constant PLD : natural := 800;	-- Pixels per Line
	constant LFD : natural := 521;	-- Lines per Frame

-- Signals
	signal hCounter : natural range 0 to PLD - 1; -- horizontal counter
	signal vCounter : natural range 0 to LFD - 1; -- verical counter

begin

	-- Main synchronization process
	sync_proc : process (clk, reset)
	begin
		if (reset = '1') then
			hCounter <= 0;
			vCounter <= 0;
		elsif (rising_edge(clk)) then
			if (hCounter = PLD - 1) then -- if hCounter == maxsize
				hCounter <= 0; -- roll over
				
				if (vCounter = LFD - 1) then -- if vcounter == maxsize
					vCounter <= 0; -- roll over
				else
					vCounter <= vCounter + 1; -- increment
				end if;
			else
				hCounter <= hCounter + 1; -- increment
			end if;
	
			-- Generates horizontal sync (active low)
			if (hCounter = PAL - 1 + HFP) then 
				HSync <= '0'; -- active
			elsif (hCounter = PAL - 1 + HFP + HPW) then 
				HSync <= '1'; -- inactive
			end if;
	
			-- Generates vertical sync (active low)
			if (vCounter = LAF - 1 + VFP) then 
				VSync <= '0'; -- active
			elsif (vCounter = LAF - 1 + VFP + VPW)  then
				VSync <= '1'; -- inactive
			end if;
		end if;
	end process; 

	-- Output the counter
	HCount <= conv_std_logic_vector(hCounter, 11);
	VCount <= conv_std_logic_vector(vCounter, 11);
	
	-- Calculate the active video region
	vidActive <= '1' when (hCounter < PAL) else '0';
	
end Behavioral;

