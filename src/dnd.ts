// iPhone and Android: no dragging yet. See dnd.web.ts for Windows, Mac and web.
import type { ComponentProps } from 'react';
import type { View } from 'react-native';
import type { Day } from './model';

export type ViewRef = ComponentProps<typeof View>['ref'];
export interface Dragged { id: string; day: Day | null }

export function useDrag(_item: Dragged): ViewRef | undefined {
  return undefined;
}
export function useDrop(_onDrop: (item: Dragged) => void): [ViewRef | undefined, boolean] {
  return [undefined, false];
}
