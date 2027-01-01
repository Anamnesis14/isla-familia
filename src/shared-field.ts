import type { EnemyAIState } from './enemy-ai';
import type { BossFight } from './boss-battles';
export type FieldEnemyView={id:string;life:number;x:number;z:number;yaw:number;hp:number;maxHp:number;state:EnemyAIState;stateTime:number;speed:number;owner:string|null;deadUntil:number;boss:BossFight|null};
export type FieldSnapshot={t:'field-state';at:number;enemies:FieldEnemyView[];hp:number};
export type FieldVital={t:'field-vital';hp:number;damage?:number;defeated?:boolean;enemyId?:string;error?:string};
export type FieldDefenseAction='guard'|'dodge'|'companion-heal'|'companion-guard'|'companion-support';
