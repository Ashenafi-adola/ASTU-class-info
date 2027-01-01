/** App-styled replacements for window.confirm and window.alert. <DialogHost /> draws them. */
export type Dialog = {
    title: string; message?: string; action?: string; danger?: boolean;
    /** A notice has only one button. */
    notice?: boolean;
};
type Open = Dialog & { close: (yes: boolean) => void };

let current: Open | null = null;
const listeners = new Set<() => void>();
const show = (next: Open | null) => { current = next; listeners.forEach((tell) => tell()); };

export const subscribeDialog = (tell: () => void) => {
    listeners.add(tell);
    return () => { listeners.delete(tell); };
};
export const getDialog = () => current;

function open(dialog: Dialog) {
    current?.close(false); // only one at a time
    return new Promise<boolean>((resolve) => show({
        ...dialog,
        close: (yes) => { show(null); resolve(yes); },
    }));
}

export const ask = (dialog: Dialog) => open(dialog);
export const notify = (title: string, message?: string) => open({ title, message, notice: true });
