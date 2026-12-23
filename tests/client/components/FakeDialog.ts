const DIALOG_METHODS = {
  showModal(this: HTMLDialogElement) {
    this.open = true;
  },
  close(this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  },
};

// jsdom has no modal dialogs. Installs a minimal version before each test and removes it after.
// Call inside a describe block. Unlike browsers, it leaves the focus alone.
export function useFakeDialog() {
  beforeEach(() => {
    Object.assign(HTMLDialogElement.prototype, DIALOG_METHODS);
  });
  afterEach(() => {
    for (const name of Object.keys(DIALOG_METHODS)) {
      Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
  });
}

// Does what browsers do when the player presses Escape in a modal dialog.
export function pressEscape(dialog: HTMLDialogElement) {
  if (dialog.open && dialog.dispatchEvent(new Event('cancel', {cancelable: true}))) {
    dialog.close();
  }
}
