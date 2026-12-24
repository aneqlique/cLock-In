import { Sheet, SheetOption } from '@/components/Sheet';

/** Asks whether a change to a repeating task is for one day or for every day from now on. */
export function ScopeSheet({ visible, title, danger, onChoose, onClose }: {
  visible: boolean;
  title: string;
  danger?: boolean;
  onChoose: (andFuture: boolean) => void;
  onClose: () => void;
}) {
  return (
    <Sheet visible={visible} size="fit" title={title} onClose={onClose}>
      <SheetOption icon="today" label="Only this one" danger={danger} onPress={() => onChoose(false)} />
      <SheetOption
        icon="repeat"
        label="This and future days"
        hint="Earlier days stay as they are"
        danger={danger}
        onPress={() => onChoose(true)}
      />
    </Sheet>
  );
}
