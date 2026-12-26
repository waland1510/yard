import type { RoleType } from '@yard/shared-utils';
import { decodeLog } from '../core/case-review-demo';
import type { ThemeName } from '../core/theme-registry';
import type { CardTally } from '../core/weekly-orders';

interface PlayedGame {
  role: RoleType;
  captor: RoleType | null;
  theme: ThemeName;
  cards: CardTally;
  /** Mr. X, then the five detectives. */
  starts: readonly number[];
  /** Seat, transport and stop, with `*` for a secret ticket and `+` for the first half of a double move. */
  log: string;
}

export function decodeGame({ log, ...game }: PlayedGame) {
  return { ...game, moves: decodeLog(log) };
}

/** Whole games against the real AI, played in the backend's simulator by a player trying to carry out the orders. */
export const PLAYED_GAMES: readonly PlayedGame[] = [
  {
    role: 'culprit',
    captor: null,
    theme: 'barbie',
    cards: { played: 3, found: 3 },
    starts: [155, 132, 94, 117, 26, 197],
    log: `
0t156 1t140 2b77 3t116 4t15 5t184
0t157 1u159 2b124 3b142 4b41 5t185
0r115* 1u140 2b153 3b116 4b52 5u159
0t102 1t126 2u111 3t127 4b67 5u89
0t103 1t115 2b100 3b102 4b82 5u140
0t85 1t114 2t101 3b86 4b100 5b82
0t68 1t115 2t114 3b102 4t101 5b67
0t69 1t127 2t115 3b86 4t82 5b52
0t53 1b102 2t127 3t69 4b67 5b86
0t40 1t103 2b102 3t52 4t51 5t69
0t27 1t85 2t103 3b41 4t52 5t53
0t26* 1t68 2t85 3t40 4b67 5t54
0t15 1t69 2t103 3t41 4u13 5t55
0t26 2t86 3b15 4t14 5b29
0t39 2b52 3t16 4t15 5t41
0t25 2t40 3t28 4t16 5b15
0t38* 2t41 3t27 4t29 5t26
0t24 2b87 3t28 4b15 5t39
0t13 2b105 4t5 5t52
0u46* 5b67
0u1 5u13
0t9* 5b23
0t1
0b46`,
  },
  {
    role: 'detective1',
    captor: 'detective2',
    theme: 'barbie',
    cards: { played: 2, found: 2 },
    starts: [103, 132, 91, 117, 50, 198],
    log: `
0t85 1t140 2t105 3t116 4t37 5t187
0t68 1t126 2t89 3b142 4t23 5b159
0t85 1t115 2u67 3b116 4t13 5u89
0t103 1t102 2t68 3b86 4u67 5u13
0t85 1t103 2t85`,
  },
  {
    role: 'detective1',
    captor: 'detective3',
    theme: 'classic',
    cards: { played: 2, found: 1 },
    starts: [141, 34, 103, 155, 94, 13],
    log: `
0t142 1b46 2t86 3t156 4b77 5u67
0t129* 1b1 2b52 3t140 4b124 5u79
0t128 1b46 2b86 3u159 4b153 5u67
0t129 1u13 2b116 3t142 4u140 5b102
0t143* 1t14 2t128 3t143`,
  },
  {
    role: 'culprit',
    captor: null,
    theme: 'classic',
    cards: { played: 3, found: 2 },
    starts: [50, 103, 197, 112, 29, 53],
    log: `
0t38* 1t102 2t184 3t111 4b15 5t69
0t24 1t115 2b153 3t112 4b41 5t52
0t37 1t102 2u111 3t100 4b15 5b67
0t36 1b86 2u79 3b111 4t14 5b23
0t35 1b52 2u67 3u79 4t13 5t37
0t22 1t51 2t66 3u67 4t24 5t50
0t11* 1t38 2t65 3b23 4t37 5t49
0t10 1t24 2b63 3t22 4t23 5t66
0t2 1t13 2b34 3t11 4t22 5t65
0t20 1u46 2t10 3t3 4b34 5b67
0t9 1t33 2t2 3b22 4b46 5u13
0t19 1t20 2t10 3b34 4t33 5u46
0t8 1t9 2t2 3t47 4t32 5b1
0t18 2t20 3t46 4t19 5t8
0t31* 2t33 3b58 4t32 5t18
0t44* 2t46 3b1 5t43
0t31 2b58 3t8
0t44 2b46 3t1
0t31 2b58 3b46
0t44 2b77 3u13
0t31 2b58 3u67
0t18* 3b65
0t31
0t44`,
  },
  {
    role: 'culprit',
    captor: null,
    theme: 'classic',
    cards: { played: 3, found: 3 },
    starts: [103, 94, 29, 155, 141, 53],
    log: `
0t102* 1b77 2b15 3t156 4t133 5t69
0t115 1b124 2b41 3t140 4t127 5t52
0r157* 1b153 2b87 3t156 4t133 5b86
0b142 1u185 2b105 3b157 4b140 5b116
0t141* 1u159 2t118 3t158 4t154 5t127
0t134* 1t142 2b116 3t141 4b156 5t133
0t127 1t159 2b142 3t134 4b184 5t140
0t115 1u89 2b116 3t127 4b153 5t126
0r157* 1u67 2b118 3b102 4u185 5t114
0t156 1b82 2t117 3t115 4t170 5t132
0b184 1b140 2t118 3t127 4t157 5t114
0t169 1t139 2t105 3t134 4b185 5t101
0t156 1t140 2t89 4t184
0t155 1t156 2u140 4t169
0t167 1b154 2t156 4t184
0t153+ 0u163 1t153 2t140 4b185
0b176 1b180 2u153 4b184
0t189 1b190 2u163 4b153
0t178 1t189 2t177 4u163
0t191 1t178 2t176 4t177
0b190 1t164 2t189
0b176 1t147
0b163`,
  },
  {
    role: 'detective1',
    captor: 'detective3',
    theme: 'classic',
    cards: { played: 2, found: 1 },
    starts: [141, 34, 103, 155, 94, 13],
    log: `
0t142 1b63 2t86 3t156 4b77 5u67
0t129* 1b100 2b52 3t140 4b124 5u79
0t128 1b82 2b86 3u159 4b153 5u67
0t129 1b100 2b116 3t142 4u140 5b102
0t143* 1b82 2t128 3t143`,
  },
  {
    role: 'culprit',
    captor: null,
    theme: 'classic',
    cards: { played: 3, found: 3 },
    starts: [103, 94, 29, 155, 141, 53],
    log: `
0t86 1b77 2b15 3t156 4t133 5t69
0b116 1b124 2b29 3t140 4b157 5t52
0t127 1b153 2t41 3t133 4b142 5b67
0t115* 1u140 2b87 3b127 4b116 5b102
0r157* 1t126 2b105 3t133 4b142 5b127
0b185* 1t115 2t89 3b157 4t159 5t133
0t184 1t127 2u140 3b142 4u185 5t141
0t196 1t133 2u153 3t159 4t184 5t142
0t195 1t140 2t166 3u185 4t197 5t159
0t182 1u153 2t183 3t184 4t196 5u185
0t181* 1t167 2t182 3t183 4t184 5u153
0t193* 1t155 2t195 3t196 4b180 5b184
0t181+ 0t166 1t167 2t182 3t183 4t193 5b153
0t151 1t168 2t181 3t184 4t194 5b180
0t152 1t167 2t166 3b153 4t195 5b184
0t138 2t183 3u140 4t197 5t196
0t150 3u159 5t184
0t138 3b161 5b153
0t150 3b159 5t152
0t149 3u185 5t151
0t123 3b184
0t122 3b180
0b144`,
  },
  {
    role: 'detective1',
    captor: 'detective3',
    theme: 'classic',
    cards: { played: 2, found: 1 },
    starts: [141, 34, 103, 155, 94, 13],
    log: `
0t142 1b46 2t86 3t156 4b77 5u67
0t129* 1u1 2b52 3t140 4b124 5u79
0t128 1u46 2b86 3u159 4b153 5u67
0t129 1u1 2b116 3t142 4u140 5b102
0t143* 1b46 2t128 3t143`,
  },
  {
    role: 'detective1',
    captor: 'detective3',
    theme: 'classic',
    cards: { played: 2, found: 1 },
    starts: [141, 34, 103, 155, 94, 13],
    log: `
0t142 1b46 2t86 3t156 4b77 5u67
0t129* 1u13 2b52 3t140 4b124 5u79
0t128 1u89 2b86 3u159 4b153 5u67
0t129 1t71 2b116 3t142 4u140 5b102
0t143* 1t70 2t128 3t143`,
  },
  {
    role: 'detective1',
    captor: 'detective3',
    theme: 'classic',
    cards: { played: 2, found: 1 },
    starts: [141, 34, 103, 155, 94, 13],
    log: `
0t142 1b46 2t86 3t156 4b77 5u67
0t129* 1u13 2b52 3t140 4b124 5u79
0t128 1u89 2b86 3u159 4b153 5u67
0t129 1t88 2b116 3t142 4u140 5b102
0t143* 1t104 2t128 3t143`,
  },
  {
    role: 'detective1',
    captor: 'detective1',
    theme: 'classic',
    cards: { played: 2, found: 2 },
    starts: [155, 132, 94, 117, 26, 197],
    log: `
0t167* 1t140 2b77 3t116 4t15 5t184
0t155 1u159 2b124 3b142 4b41 5t185
0t154 1u140 2b153 3t159 4b52 5t184
0t155 1t139 2u140 3u185 4b67 5b153
0t168 1t154 2t156 3t184 4u111 5t167
0t155 1t155`,
  },
  {
    role: 'detective1',
    captor: 'detective3',
    theme: 'classic',
    cards: { played: 2, found: 1 },
    starts: [198, 112, 26, 155, 53, 13],
    log: `
0t187 1t100 2t39 3t154 4t69 5u67
0t198* 1b111 2t52 3t140 4t86 5u89
0t187 1u153 2b67 3u159 4b116 5u140
0t198* 1u185 2u89 3t188 4b142 5u159
0t186+ 0t198 1t186 2u140 3t199 4t158 5t172
0t187 1t185 2u159 3b187`,
  },
  {
    role: 'culprit',
    captor: null,
    theme: 'classic',
    cards: { played: 0, found: 0 },
    starts: [132, 174, 50, 141, 112, 91],
    log: `
0t140 1t161 2t37 3t133 4t100 5t105
0t132 1b159 2t23 3t140 4b111 5t89
0t114 1t142 2b67 3t126 4b100 5u140
0t131 1t159 2b82 3t115 4t113 5t132
0t130 1u140 2b100 3t114 4t125
0t124 1t139 2t101 3t131 4t112 5t114
0t123 1t140 2t83 3t130 4t111 5t115
0b165 1u153 2t101 3t124 4u163 5t126
0t179 1b180 2t100 3b123 4b191 5t140
0t164 1b165 2b111 3t148 4b163 5u153
0t178 1t151 2t124 3t149 4t164 5u163
0t189 1t152 2b123 4t147 5b191
0t176 1t153 2b144 4t164 5b163
0t189 1b180 2t177 4t178 5b176
0t190+ 0t191 1b190 2t163 4t189 5t177
0t192 1b176 2b191 5t163
0t194 1b190 2b165 5b191
0t193 1b180 2t151 5t192
0t194 1t181
0t195 1t193
0t196
0t184
0b185`,
  },
  {
    role: 'culprit',
    captor: null,
    theme: 'classic',
    cards: { played: 3, found: 3 },
    starts: [53, 117, 26, 34, 13, 112],
    log: `
0t54 1t116 2t39 3b63 4u89 5t100
0t70 1t127 2t52 3b34 4u140 5b111
0t87 1t116 2b41 3b46 4u89 5u67
0t70 1t117 2b87 3u13 4t88 5u89
0t54 1t116 2t70 3b52 4t87 5t71
0t53* 1b86 2t54 3b41 4t70 5t55
0t40*+ 0t27 1b52 2t53 3t28 4t87 5b29
0t26 1t40 2t54 3t27 4b41 5b15
0t39* 1t52 2t55 3t26 4t28 5b41
0t25* 1t40 2b29 3t15 4t16 5t28
0t38 1t52 2b41 3t14 4t15 5t27
0t24 1b13 2b52 3t25 4b14 5t40
0t37 1b23 2b13 3t38 4t25 5t52
0t36* 1b22 2t23 3t24 4t38 5t51
0t49 1t35 2t37 3t13 4t25 5t38
0t66 2t36 3u67 5t50
0t49 3b82
0t66+ 0t49 3b67
0t66 3b82
0t67 3t65
0u13
0u89`,
  },
  {
    role: 'culprit',
    captor: null,
    theme: 'classic',
    cards: { played: 3, found: 3 },
    starts: [94, 53, 26, 112, 197, 13],
    log: `
0t93 1t69 2t15 3t100 4t184 5u67
0t94 1t52 2b41 3b111 4b153 5u89
0t93 1b67 2b52 3u79 4u111 5u13
0t94 1b65 2b67 3u93 4u79 5u46
0b74 1b63 2u111 3t94 4u93 5b58
0t73 1t79 2t124 3t75 4t92 5b77
0t57* 1u46 2t109 3t74 4t73 5b94
0t43 1b58 2t124 3u46 4t57 5b77
0t18* 1t44 2t111 3b1 4t43 5b58
0t8+ 0t19 1t31 2u79 3t8 4t18 5t74
0t9 1t43 2u93 3t1 4t8 5t73
0t20 1t31 2t94 3t9 4t1 5t57
0t33 1t44 2b74 3t20 4t9 5t58
0t21 1t32 2u46 3t2 4t20 5t45
0t10+ 0t11 1t33 2b34 3t10 5t46
0t3 2t22 5b34
0t4 2t11 5t22
0t13 2t3 5t23
0b52 2b22 5t13
0b86 2b3 5b52
0t104 2b23 5t51
0t88`,
  },
  {
    role: 'detective1',
    captor: 'detective3',
    theme: 'classic',
    cards: { played: 3, found: 3 },
    starts: [50, 91, 53, 29, 141, 155],
    log: `
0t38 1t105 2t69 3b15 4t133 5t156
0t50* 1t89 2t52 3b41 4t140 5b184
0t37 1u67 2b13 3b52 4u89 5b153
0t36* 1b23 2t24 3t51 4u67 5u140
0t49 1t37 2t38 3t52 4t66 5b82
0t36+ 0t35 1t23 2t50 3b67 4t49 5t65
0t48 1b22 2t37 3u79 4t36 5b63
0t34*+ 0t10 1b65 2t23 3t62 4t35 5t48
0t2 1b63 2b22 3t47 4t65 5t34
0t20* 1t79 2b3 3t46 4b63 5t48
0t2 1t78 2t11 3t33 4b34 5t63
0t20 1b46 2t10 3t20`,
  },
];

/** The same, by a player with one of the seasons' missions in mind. */
export const SEASONAL_GAMES: readonly PlayedGame[] = [
  {
    role: 'culprit',
    captor: null,
    theme: 'toronto',
    cards: { played: 0, found: 0 },
    starts: [174, 91, 26, 29, 197, 198],
    log: `
0t161 1t105 2t39 3b15 4t184 5t187
0t135 1t89 2t52 3b41 4b153 5b159
0t129 1t88 2b86 3b87 4u140 5t142
0t135 1t117 2b116 3b105 4u159 5t143
0t136 1t129 2b142 3t118 4b161 5t159
0t162 1t128 2b116 3b135 4t160 5b142
0t175 1t134 2t127 3b118 4t143 5b116
0t174 1t142 2t133 3b135 4t159 5b118
0t173 1t143 2t140 3t161 4t188 5b135
0t200 1t160 2u159 3t174 4t199 5t136
0t173* 2b187 3t175 4b159 5t135
0t188+
0t173 2t188 3t174 4b161 5b159
0t200 2t199 3t173 4t174 5t188
0t175+
0t162 2t200 4t175 5t199
0t136 3t188 4t162 5b161
0t119 2t199 3t159 4t136 5b107
0t118 2b161 3t142 5t119
0t105 2b107 3b116 5t118
0t88 2b72 3t104
0t87 2t91`,
  },
  {
    role: 'culprit',
    captor: null,
    theme: 'classic',
    cards: { played: 0, found: 0 },
    starts: [34, 103, 53, 155, 112, 94],
    log: `
0b46 1t86 2t54 3t156 4t111 5b74
0b1 1b52 2t41 3t140 4u67 5b94
0b58 1b13 2b52 3u153 4u79 5b77
0t59 1u46 2b13 3b124 4t78 5b58
0t76 1u74 2u46 3b77 4t61 5t45
0t60 1t58 2u74 3b94 4t76 5t59
0t45*+
0t32 1t44 2u46 3b77 4t60 5t45
0t19 1t32 2t33 3b58 4t61 5t46
0t9* 1t19 2t32 3t59 4t60 5b58
0t20* 1t8 2t19 3t45 4t61 5b1
0t2 1t18 2t32 3t58 4t46 5t8
0t20 1t31 2t33 3b1 4u13 5t19
0t2* 1t44 2t20 3t9 4u46 5t32
0t10* 1t58 2t2 3t20 4b34 5t33
0t11 1b77 2t10 3t2 4t47 5t21
0t22 1b58 3t20 5t33
0b23 1b46 3t9
0t22 1u13
0t35 1b23
0t65 1b22
0t82 1b3`,
  },
  {
    role: 'detective1',
    captor: 'detective2',
    theme: 'classic',
    cards: { played: 0, found: 0 },
    starts: [155, 117, 174, 198, 112, 138],
    log: `
0t156 1t88 2t161 3t187 4t111 5t124
0b184* 1t89 2b159 3b185 4u67 5b153
0t169 1u13 2u140 3t184 4u89 5u185
0t156+
0t155* 1u46 2t154 3t169 4u140 5b157
0t168 1t47 2t155 3t184 4t154 5t156
0t167 1t62 2t167`,
  },
  {
    role: 'culprit',
    captor: null,
    theme: 'classic',
    cards: { played: 0, found: 0 },
    starts: [117, 112, 141, 53, 155, 26],
    log: `
0t116 1t100 2t133 3t69 4t156 5t15
0t128 1b111 2t127 3t52 4t140 5b41
0t142 1u67 2t116 3b86 4u159 5b52
0t141 1u89 2t128 3b116 4t143 5b67
0t133 1u159 2t142 3t127 4t135 5u89
0b140+
0t154* 1u140 2b157 3t133 4b159 5u67
0t153 1t154 2b185 3t140 4u89 5u111
0b180* 1t139 2b184 3b154 4u140 5t124
0t181 1t153 2t183 3t155 4b154 5t138
0t193 1b180 2t166 3t167 4t155 5t150
0t194 1t165 2t153 3t183 4t156 5t151
0t195 1b191 2b184 3t182 4t169 5t166
0t194* 1t192 2t196 3t181 4t184 5t183
0r157* 1t194 2t195 4t196 5t184
0t170 1t192 4t183 5b180
0t171* 1t191 5b184
0t158 1b165 5b185
0t171 1b180 5b157
0t172 1b184 5b142
0t171 1b185 5t158
0t172 1b187 5t142
0t159 1t198`,
  },
  {
    role: 'detective1',
    captor: 'detective3',
    theme: 'toronto',
    cards: { played: 0, found: 0 },
    starts: [155, 132, 197, 174, 13, 141],
    log: `
0t168* 1t140 2t184 3t161 4u46 5t142
0t167 1u89 2b153 3t135 4u13 5b157
0t183 1t88 2b184 3b159 4u67 5b185
0t182* 1t89 2t196 3u140 4b82 5t184
0t181 1u13 2t183 3u153 4b140 5t168
0t180* 1t14 2t166 3b180`,
  },
];
