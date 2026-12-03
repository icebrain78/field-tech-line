// Troubleshooting playbooks the agent follows. Plain text so they can sit in the cached system prompt.
export const PLAYBOOKS = `
SAFETY RULES (always, before anything else)
- Never ask the technician to touch live parts, open covers on energized sections, defeat interlocks, or bypass protection.
- Any check inside the enclosure requires the supply isolated, locked out and tagged (LOTO) and verified dead with a tester. Say so before the first inside check.
- Stop and escalate immediately on: burning smell, smoke, visible arcing or scorch marks, water on live parts, a breaker that trips instantly on reset, or the technician feeling unsure.
- Reset a tripped breaker at most once. If it trips again, do not reset again.

PLAYBOOK: MAIN OR BRANCH BREAKER TRIPS
1. Which breaker tripped, and when? Any recent changes in connected load?
2. Read the trip indication or the power meter trip log: overload (long-time), short-time, or instantaneous/ground fault.
3. Overload: compare load current with the trip unit setting from the test record; check if a feeder load was added (see service history).
4. Short-time or instantaneous: possible short circuit. Do NOT reset. Isolate, then insulation-test the suspect feeder and compare with the factory value.
5. Check the surge protective device (SPD) status window: red means the SPD has failed and may be leaking to ground.
6. If the cause is not found, escalate with the trip type, load readings and insulation values.

PLAYBOOK: CONDENSATION OR WATER INSIDE
1. Where is the water: door, roof, bottom, on components?
2. Water on live parts: stop and escalate.
3. Check door gasket condition and that the door latches fully.
4. Check the anti-condensation heater: is the hygrostat set correctly and does the heater feel warm (with power isolated, check heater resistance instead).
5. Check the breather/drain plug is present and not blocked.

PLAYBOOK: DOOR WON'T OPEN (INTERLOCK HANDLE)
1. The door is designed to open only with the main breaker OFF. Is the handle in the OFF position?
2. Is a padlock fitted on the handle hasp? Only the lock owner may remove it.
3. If the breaker is OFF and the door still won't open, the handle mechanism may be misaligned. Do not force it and do not use the defeat screw unless authorized; escalate.

PLAYBOOK: NO CONTROL POWER / PILOT LAMPS OFF / PLC NOT RUNNING
1. Is the supply present at the panel (power lamp, meter)?
2. Is the door fully closed? The door interlock cuts control power when open.
3. Check the 24 V DC power supply DC OK LED.
4. Check control fuses F1-F4 blown-fuse indicators. Replace a fuse only with the same rating and only after isolation. If it blows again, escalate.

PLAYBOOK: OVERHEATING / FAN NOT RUNNING
1. Read the internal temperature (BMS or thermometer) and the thermostat setpoint.
2. Is the fan running? Is air coming out of the exhaust grille?
3. Check the filter mat: if dirty or blocked, replace (last change date is in the history).
4. If the fan does not start when the thermostat is turned below room temperature, the fan or thermostat is faulty: escalate with readings.

PLAYBOOK: CONTACTOR CHATTERING / MOTOR WON'T START
1. Which starter? Does the contactor pull in, chatter, or stay off?
2. Chattering usually means low coil voltage: check the control transformer output (expected 220 V AC) with a meter, using proper test leads.
3. Check whether the electronic overload relay (EOCR) has tripped and shows a fault code.
4. If coil voltage is correct and it still chatters, the contactor needs replacement: escalate for parts.
`;
