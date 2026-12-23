import type { RecordedGame } from '../core/case-review-demo';

/**
 * Whole games from the backend's simulator in which the Reconstruction once said something untrue.
 * Each is named for its matchup, length and seed.
 */
/** Caught in 14 rounds. */
export const HEURISTIC_V_CRAFTY_FULL_39: RecordedGame = {
  length: 'full',
  starts: [141, 50, 117, 198, 29, 91],
  log: `
0t134 1t37 2t116 3t187 4b15 5t105
0t141 1t23 2b142 3b159 4b29 5t89
0t133 1b67 2b157 3u140 4b55 5u159
0t127 1b102 2b133 3t126 4b89 5u140
0t116 1t115 2t141 3t114 4u159 5t133
0b86 1t127 2t142 3t115 4b135 5b157
0b87* 1t116 2t143 3t102 4b118 5b142
0b41 1b86 2t159 3b67 4t105 5b116
0b15 1b52 2u89 3u13 4b87 5b86
0t5 1b41 2b55 3b14 4t88 5b52
0t16 1b15 2b29 3t25 4t105 5t39
0t28 1t16 2t41 3t14 4t91 5t26
0t27+ 0t40 1t28 2t40`,
};

/** Caught in 10 rounds. */
export const HEURISTIC_V_CRAFTY_FULL_14: RecordedGame = {
  length: 'full',
  starts: [132, 34, 26, 138, 91, 50],
  log: `
0t114 1b63 2t15 3t124 4t105 5t37
0t115 1b34 2b41 3b153 4t89 5t23
0t114 1b63 2b52 3u140 4u67 5t13
0t101 1b100 2b86 3t126 4b82 5u67
0t83* 1t113 2b102 3t114 4b140 5b82
0t101*+ 0t83* 1t100 2b67 3t126 4u153 5t65
0t101+ 0t83 1b82 2b102 3t114 4u140 5b67
0t101* 1b100 2t115 3t101`,
};

/** Cornered in 18 rounds. */
export const HEURISTIC_V_CRAFTY_FULL_5: RecordedGame = {
  length: 'full',
  starts: [132, 198, 50, 197, 13, 174],
  log: `
0t140 1t187 2t38 3t184 4u89 5t161
0b82* 1b159 2t51 3b153 4u67 5t135
0b100 1u140 2t52 3u111 4b82 5b159
0t113* 1u153 2b67 3t112 4t101 5u140
0t125+ 0t131 1u111 2b82 3t100 4t114 5t126
0t130* 1u79 2t65 3b63 4t113 5t140
0t124 1t78 2b67 3t79 4t100 5u153
0t123 1t97 2u111 3t78 4t112 5b124
0t149 1t96 2t110 3t97 4t125 5b153
0t165 1t109 2t111 3t78 4t131 5u140
0t151 1t124 2u153 3b77 4t130 5t154
0t165 1b123 2b180 3b124 4t139 5t153
0b191* 1t149 2t165 3b123 4t140 5b180
0b163* 1t150 2b191 3b165 4u153 5b190
0t164 1t151 2b163 3t179 4b180 5t191
0t147 1t152 2t164 3t165 4b190 5b163
0t137 2t147 3b123 4b180 5b144`,
};

/** Caught in 2 rounds. */
export const HEURISTIC_V_RANDOM_QUICK_17: RecordedGame = {
  length: 'quick',
  starts: [53, 50, 132, 94, 13, 141],
  log: `
0t69+ 0t52 1t38 2t140 3b74 4b52`,
};

/** Stranded in 18 rounds. */
export const RANDOM_V_CRAFTY_FULL_10: RecordedGame = {
  length: 'full',
  starts: [34, 141, 155, 50, 26, 197],
  log: `
0t10 1t133 2t168 3t38 4t39 5t195
0t11* 1b140 2t184 3t24 4t52 5t194
0t10 1t156 2b180 3t13 4t51 5t192
0t11* 1b184 2t193 3u89 4t68 5t191
0t10* 1t169 2t194 3u67 4t51 5b163
0t2 1t184 2t193 3u89 4t67 5t164
0t20 1t169 2t181 3u140 4b23 5t178
0t9 1t184 2t182 3t133 4b67 5t189
0t1 1t185 2t195 3b140 4b102 5t178
0t9* 1u159 2t197 3b82 4b86 5t191
0t20 1b135 2t184 3t66 4t104 5b163
0t9 1t161 2b180 3t65 4t86 5u153
0t20 1b107 2b165 3t66 4b87 5t166
0t9 1b72 2b180 3t65 4t88
0t1* 1b105 2b153 3t66 4t117
0t9 1t91 2b124 3t49
0t19 1t90 2b77
0t9 2b94`,
};

/** Cornered in 8 rounds. */
export const SHY_V_FLEEING_FULL_20: RecordedGame = {
  length: 'full',
  starts: [117, 198, 34, 13, 138, 197],
  log: `
0t129+ 0t128* 1t187 2b46 3u89 4t124 5t184
0t116*+ 0t127* 1b185 2u79 3u140 4b111 5b156
0t134* 1b157 2u67 3b133 4u79 5b140
0t128* 1b142 2u89 3t141 4u67 5u159
0t129 1t143 2t88 3t142 4u89 5b135
0t117 1t129 2t105 3b116 4t88 5b118`,
};

/** Caught in 4 rounds. */
export const HEURISTIC_V_CRAFTY_FULL_4: RecordedGame = {
  length: 'full',
  starts: [155, 132, 141, 94, 198, 50],
  log: `
0t167* 1t140 2t142 3b77 4t187 5t49
0t168* 1u159 2b157 3b124 4b185 5t66
0t155 1u140 2t156 3b153 4t184 5t82
0t167 1t154 2t155 3t167`,
};

/** Caught in 11 rounds. */
export const HEURISTIC_V_CRAFTY_QUICK_19: RecordedGame = {
  length: 'quick',
  starts: [138, 112, 103, 29, 198, 91],
  log: `
0t150 1t100 2t102 3b15 4t187 5t105
0t151 1b111 2b67 3b29 4b185 5t89
0t165* 1u153 2u111 3t41 4t184 5u140
0t149 1b124 2u153 3b52 4b180 5t156
0t150* 1t123 2b124 3b67 4t165 5t140
0t151+ 0t166 1b144 2b153 3u111 4t151 5b154
0t183 1b123 2t166 3u153 4t165 5b156
0t182 1t149 2t183 3t166 4t180 5b184
0t195 1t165 2t182 3t183 4t193 5t197
0t194 1t180 2t195 3t182 4t194`,
};
