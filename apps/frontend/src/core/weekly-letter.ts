import { wording } from '../i18n/wording';
import type { OrderSide } from './weekly-orders';

const { openings, postscripts, signOffs, addressed } = wording().orders;

const turn = (lines: readonly string[], week: number) => lines[(week - 1) % lines.length];

export const openingFor = (week: number): string => turn(openings, week);
export const postscriptFor = (week: number): string => turn(postscripts, week);
export const signOffFor = (week: number): string => turn(signOffs, week);
export const addressedTo = (side: OrderSide): string => addressed[side];
