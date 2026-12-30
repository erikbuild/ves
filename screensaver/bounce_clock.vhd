----------------------------------------------------------------------------------
-- Company: 
-- Engineer: 
-- 
-- Create Date:    17:59:36 12/13/2010 
-- Design Name: 
-- Module Name:    bounce_clock - Behavioral 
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
--		Adapter from clock_divider.vhd provided by Dr. Chandy.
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

entity bounce_clock is
	generic (divisor : positive := 262144);
	port ( 	clk_in : in std_logic;
				reset : in std_logic;
				clk_out : out std_logic
			);
end bounce_clock;

architecture Behavioral of bounce_clock is
	signal clk : std_logic;
begin

	process (clk_in, reset)
		variable vCount : natural range 0 to divisor/2-1;
	begin
		if (reset = '1') then
			vCount := 0;
			clk <= '0';
		elsif (rising_edge(clk_in)) then
			if (vCount = divisor/2-1) then
				vCount := 0;
				clk <= not clk;
			else 
				vCount := vCount + 1;
			end if;
		end if;
	end process;
		
		clk_out <= clk;

end Behavioral;

