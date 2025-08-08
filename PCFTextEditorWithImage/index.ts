import { IInputs, IOutputs } from "./generated/ManifestTypes";

export class PCFTextEditorWithImage
  implements ComponentFramework.StandardControl<IInputs, IOutputs>
{
  /**
   * Empty constructor.
   */
  private _value = "";
  private _notifyOutputChanged: () => void;
  private textArea!: HTMLDivElement;
  private container!: HTMLDivElement;
  private hiddenFileInput!: HTMLInputElement;

  constructor() {
    // Empty
  }

  /**
   * Used to initialize the control instance. Controls can kick off remote server calls and other initialization actions here.
   * Data-set values are not initialized here, use updateView.
   * @param context The entire property bag available to control via Context Object; It contains values as set up by the customizer mapped to property names defined in the manifest, as well as utility functions.
   * @param notifyOutputChanged A callback method to alert the framework that the control has new outputs ready to be retrieved asynchronously.
   * @param state A piece of data that persists in one session for a single user. Can be set at any point in a controls life cycle by calling 'setControlState' in the Mode interface.
   * @param container If a control is marked control-type='standard', it will receive an empty div element within which it can render its content.
   */
  public init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    state: ComponentFramework.Dictionary,
    container: HTMLDivElement
  ): void {
    this._notifyOutputChanged = notifyOutputChanged;
    this.container = container;

    //Text Area Initialization
    this.textArea = document.createElement("div");
    this.textArea.contentEditable = "true"; // Make the div editable like a text area
    this.textArea.style.minHeight = "200px"; // Set a minimum height
    this.textArea.style.border = "1px solid #ccc"; // Add a border for visibility
    this.textArea.style.padding = "10px"; // Add some padding for better appearance
    this.textArea.style.overflowY = "auto"; // Allow scrolling if content exceeds height
    this.textArea.style.marginBottom = "40px"; // Add some space below the text area
    this.textArea.id = "textArea";
    this.textArea.dir = "ltr"; // Set text direction to auto
    this.textArea.style.direction = "ltr"; // Ensure text direction is left-to-right
    this.textArea.style.textAlign = "left"; // Align text to start
    this.container.appendChild(this.textArea);

    // Create hidden input[type=file]
    this.hiddenFileInput = document.createElement("input");
    this.hiddenFileInput.type = "file";
    this.hiddenFileInput.accept = "image/*";
    this.hiddenFileInput.style.display = "none";
    this.container.appendChild(this.hiddenFileInput);

    this.hiddenFileInput.addEventListener("change", async (event: Event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (file) {
        const base64 = await this.convertToBase64(file);
        this.insertImageAtCursor(base64);
        this._value = this.textArea.innerHTML;
        this._notifyOutputChanged();
        this.hiddenFileInput.value = ""; // Reset for next upload
      }
    });

    // Create visible browse button (bottom-left)
    const browseBtn = document.createElement("button");
    browseBtn.innerText = "Add Image";
    browseBtn.style.display = "block";
    browseBtn.style.marginTop = "5px";
    browseBtn.style.marginLeft = "0px"; // Optional: aligns to left
    browseBtn.style.padding = "6px 12px";
    browseBtn.style.cursor = "pointer";

    // Container needs to be relative
    this.container.style.position = "relative";
    this.container.appendChild(browseBtn);

    browseBtn.addEventListener("click", () => {
      this.hiddenFileInput.click();
    });

    this.textArea.addEventListener("input", () => {
      this._value = this.textArea.innerHTML;
      this._notifyOutputChanged();
    });

    // Add control initialization code
  }

  /**
   * Called when any value in the property bag has changed. This includes field values, data-sets, global values such as container height and width, offline status, control metadata values such as label, visible, etc.
   * @param context The entire property bag available to control via Context Object; It contains values as set up by the customizer mapped to names defined in the manifest, as well as utility functions
   */
  public updateView(context: ComponentFramework.Context<IInputs>): void {
    // Add code to update control view
    const fieldValue = context.parameters.textField.raw || "";
    if (fieldValue !== this._value) {
      this._value = fieldValue;
      this.textArea.innerHTML = this._value; // Update the text area with the current value
    }
  }

  /**
   * It is called by the framework prior to a control receiving new data.
   * @returns an object based on nomenclature defined in manifest, expecting object[s] for property marked as "bound" or "output"
   */
  public getOutputs(): IOutputs {
    return { textField: this._value }; // Return the current value of the text area
  }

  /**
   * Called when the control is to be removed from the DOM tree. Controls should use this call for cleanup.
   * i.e. cancelling any pending remote calls, removing listeners, etc.
   */
  public destroy(): void {
    // Add code to cleanup control if necessary
  }

  private convertToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(reader.result as string);
      };
      reader.onerror = (error) => {
        reject(error);
      };
      reader.readAsDataURL(file); // Read the file as a data URL
    });
  }

  // Inserts image at current cursor location
  private insertImageAtCursor(base64: string): void {
    const img = document.createElement("img");
    img.src = base64;
    img.style.maxWidth = "100%";
    img.style.display = "block";
    img.style.marginTop = "10px";
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.collapse(false);
      range.insertNode(img);
      // Move cursor after image
      range.setStartAfter(img);
      range.setEndAfter(img);
      selection.removeAllRanges();
      selection.addRange(range);
    } else {
      // fallback: append at the end
      this.textArea.appendChild(img);
    }
  }
}
