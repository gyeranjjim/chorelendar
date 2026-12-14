import { useEffect, useRef, useState } from 'react';

import type { Dragged, ViewRef } from './dnd';

let dragging: Dragged | null = null;

export function useDrag(item: Dragged): ViewRef {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.draggable = true;
    node.ondragstart = e => {
      dragging = item;
      e.dataTransfer!.effectAllowed = 'move';
      e.dataTransfer!.setData('text/plain', item.id);
    };
    node.ondragend = () => { dragging = null; };
  });
  return ref as unknown as ViewRef;
}

export function useDrop(onDrop: (item: Dragged) => void): [ViewRef, boolean] {
  const ref = useRef<HTMLElement>(null);
  const [over, setOver] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.ondragover = e => { if (dragging) { e.preventDefault(); setOver(true); } };
    node.ondragleave = e => { if (!node.contains(e.relatedTarget as Node | null)) setOver(false); };
    node.ondrop = e => {
      e.preventDefault();
      setOver(false);
      if (dragging) onDrop(dragging);
      dragging = null;
    };
  });
  return [ref as unknown as ViewRef, over];
}
