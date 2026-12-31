const JADE_CODEX_PATH = "M252.794 108.802C289.191 99.0484 326.265 110.305 351.148 135.135C385.113 126.072 422.85 134.862 449.492 161.505C476.136 188.149 484.925 225.888 475.862 259.85V259.854C500.696 284.735 511.95 321.81 502.198 358.207C492.447 394.602 464.161 421.084 430.215 430.217C421.083 464.162 394.603 492.448 358.206 502.199C321.812 511.951 284.734 500.693 259.852 475.864C225.887 484.927 188.15 476.137 161.507 449.495C134.864 422.851 126.073 385.111 135.136 351.149C110.304 326.266 99.0496 289.192 108.801 252.795C118.552 216.4 146.84 189.918 180.784 180.785C189.917 146.841 216.396 118.553 252.794 108.802ZM374.292 407.145C374.292 411.271 372.092 415.086 368.517 417.148L283.723 466.102C302.487 480.585 327.555 486.459 352.217 479.852C386.997 470.532 410.068 439.312 410.555 405.006V317.717C410.555 315.08 409.125 312.621 406.843 311.303L374.292 292.509V407.145ZM251.868 415.897C248.296 417.959 243.893 417.959 240.317 415.897L155.526 366.942C152.366 390.436 159.811 415.08 177.866 433.136H177.863C203.325 458.594 241.896 462.962 271.85 446.232L347.449 402.586C349.735 401.268 351.148 398.8 351.148 396.163V358.579L251.868 415.897ZM368.602 220.628C366.319 219.309 363.474 219.318 361.191 220.637L328.641 239.431L427.921 296.749C431.496 298.811 433.697 302.627 433.697 306.752V404.661C455.622 395.654 473.244 376.881 479.851 352.218C489.169 317.442 473.668 281.85 444.201 264.274L368.602 220.628ZM177.303 206.34C155.377 215.348 137.756 234.122 131.148 258.783C121.832 293.561 137.331 329.153 166.799 346.727L242.398 390.373C244.68 391.692 247.525 391.684 249.807 390.366L282.357 371.572L183.078 314.253C179.504 312.189 177.303 308.375 177.303 304.251V206.34ZM259.849 279.145V331.858L305.5 358.213L351.15 331.858V279.145L305.5 252.789L259.849 279.145ZM327.276 144.9C308.512 130.418 283.445 124.543 258.782 131.15C224.002 140.471 200.931 171.691 200.445 205.995V293.286C200.445 295.923 201.875 298.381 204.158 299.7L236.707 318.493V203.856C236.707 199.731 238.909 195.916 242.483 193.853L327.276 144.9ZM433.137 177.867C407.675 152.407 369.103 148.038 339.149 164.769L263.55 208.415C261.265 209.734 259.852 212.202 259.852 214.838V252.423L359.132 195.105C362.703 193.041 367.108 193.041 370.682 195.105L455.473 244.06C458.635 220.567 451.189 195.922 433.135 177.867H433.137Z"
const JADE_AG_ARCH_PATH = "M12 1.4C15.1 1.4 17.6 7.5 19.7 14.1C20.9 17.8 22.1 20.1 23.0 21.3C23.6 22.1 22.9 23.0 21.8 22.6C19.6 21.8 18.0 19.4 16.4 16.6C15.1 14.3 13.7 12.7 12 12.7C10.3 12.7 8.9 14.3 7.6 16.6C6.0 19.4 4.4 21.8 2.2 22.6C1.1 23.0 0.4 22.1 1.0 21.3C1.9 20.1 3.1 17.8 4.3 14.1C6.4 7.5 8.9 1.4 12 1.4Z"
const JADE_DEEPSEEK_PATH = "M23.748 4.482c-.254-.124-.364.113-.512.234-.051.039-.094.09-.137.136-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.156-.708-.311-.955-.65-.172-.241-.219-.51-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.093.172.187.129.323-.082.28-.18.552-.266.833-.055.179-.137.217-.329.14a5.526 5.526 0 0 1-1.736-1.18c-.857-.828-1.631-1.742-2.597-2.458a11.365 11.365 0 0 0-.689-.471c-.985-.957.13-1.743.388-1.836.27-.098.093-.432-.779-.428-.872.004-1.67.295-2.687.684a3.055 3.055 0 0 1-.465.137 9.597 9.597 0 0 0-2.883-.102c-1.885.21-3.39 1.102-4.497 2.623C.082 8.606-.231 10.684.152 12.85c.403 2.284 1.569 4.175 3.36 5.653 1.858 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.133-.284 4.994-1.86.47.234.962.327 1.78.397.63.059 1.236-.03 1.705-.128.735-.156.684-.837.419-.961-2.155-1.004-1.682-.595-2.113-.926 1.096-1.296 2.746-2.642 3.392-7.003.05-.347.007-.565 0-.845-.004-.17.035-.237.23-.256a4.173 4.173 0 0 0 1.545-.475c1.396-.763 1.96-2.015 2.093-3.517.02-.23-.004-.467-.247-.588zM11.581 18c-2.089-1.642-3.102-2.183-3.52-2.16-.392.024-.321.471-.235.763.09.288.207.486.371.739.114.167.192.416-.113.603-.673.416-1.842-.14-1.897-.167-1.361-.802-2.5-1.86-3.301-3.307-.774-1.393-1.224-2.887-1.298-4.482-.02-.386.093-.522.477-.592a4.696 4.696 0 0 1 1.529-.039c2.132.312 3.946 1.265 5.468 2.774.868.86 1.525 1.887 2.202 2.891.72 1.066 1.494 2.082 2.48 2.914.348.292.625.514.891.677-.802.09-2.14.11-3.054-.614m1-6.44a.306.306 0 0 1 .415-.287.302.302 0 0 1 .2.288.306.306 0 0 1-.31.307.303.303 0 0 1-.304-.308zm3.11 1.596c-.2.081-.399.151-.59.16a1.245 1.245 0 0 1-.798-.254c-.274-.23-.47-.358-.552-.758a1.73 1.73 0 0 1 .016-.588c.07-.327-.008-.537-.239-.727-.187-.156-.426-.199-.688-.199a.559.559 0 0 1-.254-.078.253.253 0 0 1-.247-.311c.035-.164.156-.255.309-.278.411-.063.829.117 1.189.344.426.27.87.525 1.349.721.282.113.435.39.356.686-.066.248-.25.438-.485.535z"
const JADE_CLAUDE_PATH = "m50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999-.064.065Z"
const JADE_GROK_PATHS = [
  "M9.26905 15.284L17.2479 9.36086C17.6391 9.07047 18.1981 9.18374 18.3845 9.63478C19.3655 12.0135 18.9272 14.8721 16.9755 16.8349C15.0238 18.7976 12.3082 19.228 9.8261 18.2477L7.1146 19.5102C11.0037 22.1834 15.7263 21.5223 18.6774 18.5525C21.0182 16.1985 21.7432 12.9897 21.0653 10.0961L21.0714 10.1023C20.0884 5.85143 21.3131 4.15233 23.8218 0.677913C23.8812 0.595532 23.9406 0.513151 24 0.428711L20.6987 3.74866V3.73836L9.267 15.2861",
  "M7.62249 16.7237C4.83113 14.0422 5.3124 9.89222 7.69417 7.49905C9.45541 5.72786 12.341 5.00497 14.86 6.06768L17.5653 4.81138C17.0779 4.45714 16.4533 4.07613 15.7365 3.80839C12.4966 2.46764 8.6178 3.13492 5.98413 5.78141C3.45081 8.32904 2.65415 12.2463 4.02219 15.5889C5.04412 18.0871 3.36889 19.8541 1.68137 21.6377C1.08337 22.2699 0.483318 22.9022 0 23.5716L7.62045 16.7257",
]
const JADE_CURSOR_PATH = "M457.43,125.94L244.42,2.96c-6.84-3.95-15.28-3.95-22.12,0L9.3,125.94c-5.75,3.32-9.3,9.46-9.3,16.11v247.99c0,6.65,3.55,12.79,9.3,16.11l213.01,122.98c6.84,3.95,15.28,3.95,22.12,0l213.01-122.98c5.75-3.32,9.3-9.46,9.3-16.11v-247.99c0-6.65-3.55-12.79-9.3-16.11h-.01ZM444.05,151.99l-205.63,356.16c-1.39,2.4-5.06,1.42-5.06-1.36v-233.21c0-4.66-2.49-8.97-6.53-11.31L24.87,145.67c-2.4-1.39-1.42-5.06,1.36-5.06h411.26c5.84,0,9.49,6.33,6.57,11.39h-.01Z"
const JADE_OPENCODE_PATHS = ["M24 32H8V16H24V32Z", "M24 8H8V32H24V8ZM32 40H0V0H32V40Z"]
const JADE_PI_PATHS = ["M165.29 165.29H517.36V400H400V517.36H282.65V634.72H165.29ZM282.65 282.65V400H400V282.65Z", "M517.36 400H634.72V634.72H517.36Z"]
const JADE_COPILOT_PATHS = [
  "M23.922 16.992c-.861 1.495-5.859 5.023-11.922 5.023-6.063 0-11.061-3.528-11.922-5.023A.641.641 0 0 1 0 16.736v-2.869a.841.841 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.195 10.195 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952 1.399-1.136 3.392-2.093 6.122-2.093 2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.832.832 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256ZM12.172 11h-.344a4.323 4.323 0 0 1-.355.508C10.703 12.455 9.555 13 7.965 13c-1.725 0-2.989-.359-3.782-1.259a2.005 2.005 0 0 1-.085-.104L4 11.741v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.323 4.323 0 0 1-.355-.508h-.016.016Zm.641-2.935c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z",
  "M14.5 14.25a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0v-2a1 1 0 0 1 1-1Zm-5 0a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0v-2a1 1 0 0 1 1-1Z",
]
const JADE_KIRO_PATH = "M6 3h4v7.5L16.5 3H21l-7.2 8.2L21.5 21h-4.7l-6-7.8H10V21H6V3Z"
const JADE_MUSE_PATH = "M6.5 16.5c-2.5 0-4.5-2-4.5-4.5s2-4.5 4.5-4.5c2.9 0 4.3 3.2 5.5 4.5 1.2 1.3 2.6 4.5 5.5 4.5 2.5 0 4.5-2 4.5-4.5s-2-4.5-4.5-4.5c-2.9 0-4.3 3.2-5.5 4.5-1.2 1.3-2.6 4.5-5.5 4.5Z"
const JADE_RELAY_PATHS = ["M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", "M5 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", "M19 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z", "M12 5v6", "M12 11l-5.6 5.6", "M12 11l5.6 5.6"]
const JADE_WORKBUDDY_BG_PATH = "M18.821 0H5.179A5.18 5.18 0 0 0 0 5.179v13.642A5.18 5.18 0 0 0 5.179 24h13.642A5.18 5.18 0 0 0 24 18.821V5.179A5.18 5.18 0 0 0 18.821 0"
const JADE_WORKBUDDY_BODY_PATH = "M18.456 2.031c.235-.21.25-.219.422-.23.28-.02.535.115.971.512 1.019.925 2.437 2.827 3.318 4.452l.34.63.482.24c.464.235 1.226.715 1.544.973.144.12.165.122.315.064.675-.263 1.642.086 2.495.904.768.736 1.504 1.994 1.786 3.044.041.17.096.533.116.803.064.95-.24 1.708-.827 2.052-.12.069-.128.088-.125.386.027 1.423-.356 2.842-1.126 4.227-.87 1.555-2.418 3.163-4.513 4.679-1.126.819-3.788 2.37-4.991 2.915-2.884 1.298-5.196 1.795-7.204 1.55-1.197-.146-2.553-.613-3.355-1.156-.211-.146-.245-.155-.406-.109-.859.247-1.983-.26-2.938-1.32-.381-.424-.996-1.465-1.196-2.022-.461-1.303-.37-2.48.245-3.182.159-.181.164-.189.129-.493a12 12 0 0 1-.057-1.71l.02-.445-.666-1.18c-1.033-1.838-1.69-3.381-1.943-4.56-.133-.647-.125-.934.039-1.146.1-.128.428-.261.823-.335.994-.174 3.162-.016 5.575.41l.25.044.551-.488c.914-.81 1.522-1.263 2.642-1.962 1.166-.73 2.483-1.33 3.967-1.806l.475-.152.262-.687c.937-2.473 1.896-4.295 2.58-4.902m-7.845 12.67c-1.059.61-1.588.916-1.977 1.259a5.21 5.21 0 0 0-1.494 5.57c.165.491.47 1.02 1.082 2.08.61 1.058.917 1.587 1.26 1.976a5.21 5.21 0 0 0 5.571 1.493c.491-.165 1.02-.471 2.079-1.082l6.09-3.516c1.058-.611 1.587-.916 1.976-1.259a5.21 5.21 0 0 0 1.492-5.572c-.165-.491-.47-1.02-1.082-2.079-.611-1.058-.916-1.588-1.259-1.976a5.21 5.21 0 0 0-5.571-1.493c-.491.165-1.02.47-2.08 1.082z"
const JADE_WORKBUDDY_EYES_PATH = "M13.882 18.795a1.203 1.203 0 0 0-2.083 1.203l1.295 2.243a1.203 1.203 0 1 0 2.083-1.203zm6.49-3.747a1.203 1.203 0 1 0-2.083 1.203l1.295 2.243a1.203 1.203 0 0 0 2.083-1.203z"
const JADE_BRAND_GLYPHS = {
  deepseek: { color: "var(--bar-deepseek)", paths: [JADE_DEEPSEEK_PATH], fill: true },
  glm: { color: "var(--bar-glm)", paths: ["M5 6h14l-14 12h14"] },
  minimax: { color: "var(--bar-minimax)", paths: ["M4 17V7l4 6 4-6 4 6 4-6v10"] },
  kimi: { color: "var(--bar-kimi)", paths: ["M18 14.5A6.5 6.5 0 1 1 9.5 6a5.2 5.2 0 0 0 8.5 8.5Z"] },
  qwen: { color: "var(--bar-qwen)", paths: ["M12 3 4.5 7.5v9L12 21l7.5-4.5v-9L12 3Z", "M12 8.5 8.5 14h7L12 8.5Z"] },
  codebuddy: { color: "var(--bar-codebuddy)", paths: ["m8 8-4 4 4 4", "m16 8 4 4-4 4", "m14 5-4 14"] },
  qoder: { color: "var(--bar-qoder)", paths: ["M12 4a7 7 0 1 0 4.9 12", "m14.5 14.5 5 5"] },
  gemini: { color: "var(--bar-gemini)", paths: ["M12 2.5C12.8 8.2 15.8 11.2 21.5 12 15.8 12.8 12.8 15.8 12 21.5 11.2 15.8 8.2 12.8 2.5 12 8.2 11.2 11.2 8.2 12 2.5Z"], fill: true },
  cline: { color: "var(--bar-cline)", paths: ["M17 7a7 7 0 1 0 0 10"] },
  amp: { color: "var(--bar-amp)", paths: ["M13 2 5 13h6l-1 9 9-12h-6l0-8Z"] },
  auggie: { color: "var(--bar-auggie)", paths: ["M12 3 4 20h3.5l4.5-10 4.5 10H20L12 3Z", "M8.5 14.5h7"] },
  goose: { color: "var(--bar-goose)", paths: ["M6 16c0-4 3-9 7-10 2.5-.6 5 1 5 3.2 0 1.8-1.8 2.8-3.5 3.2l-2 .5c-1.5.4-2.5 1.8-2.5 3.5V20H6v-4Z"] },
  devin: { color: "var(--bar-devin)", paths: ["M6 4h5.5a7.5 7.5 0 0 1 0 16H6V4Z", "M10 8v8"] },
  junie: { color: "var(--bar-junie)", paths: ["M15 4v10a4.5 4.5 0 0 1-8 2.8", "M12 4h6"] },
  openrouter: { color: "var(--bar-openrouter)", paths: ["M4 7h6l4 10h6", "m17 4 3 3-3 3", "m17 14 3 3-3 3"] },
  siliconflow: { color: "var(--bar-siliconflow)", paths: ["M4 15c3-6 5-6 8 0s5 6 8 0", "M4 9c3-4 5-4 8 0s5 4 8 0"] },
  balances: { color: "var(--bar-balances)", paths: ["M3.5 7.5A2.5 2.5 0 0 1 6 5h12a2.5 2.5 0 0 1 2.5 2.5v9A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5v-9Z", "M15 12h5.5", "M16.5 12a.5.5 0 1 0 1 0 .5.5 0 0 0-1 0Z"] },
  fx: { color: "var(--bar-fx)", paths: ["M10 5H8.5A2.5 2.5 0 0 0 6 7.5V19", "M4 11h6", "m13.5 11 5.5 8", "m19 11-5.5 8"] },
}

function jadeRelayAccent(name) {
  const s = String(name || "").toLowerCase()
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return "var(--relay-" + (h % 6) + ")"
}

function jadeCreateIconHelpers(doc, agUid) {
  const ns = "http://www.w3.org/2000/svg"
  let iconCounter = 0
  function node(parent, tag, cls, text) {
    const el = doc.createElement(tag)
    if (cls) el.className = cls
    if (text != null) el.textContent = text
    parent.append(el)
    return el
  }
  function svgEl(tag, attrs={}) {
    const el = doc.createElementNS(ns, tag)
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
    return el
  }
  function svgPaths(parent, cls, paths, size=13, strokeW=1.8) {
    const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"none", stroke:"currentColor", "stroke-width":strokeW, "stroke-linecap":"round", "stroke-linejoin":"round", "aria-hidden":"true", class:cls})
    for (const d of paths) svg.append(svgEl("path", {d}))
    parent.append(svg)
    return svg
  }
  function radialGlow(defs, id, cx, cy, r, stops) {
    const g = svgEl("radialGradient", {id, cx, cy, r})
    for (const [offset, color, opacity] of stops) {
      const s = svgEl("stop", {offset, "stop-color":color, "stop-opacity":opacity})
      g.append(s)
    }
    defs.append(g)
  }
  function jadeIcon(parent, key, name, driver="", size=14) {
    const box = node(parent, "span", "icon-box")
    box.setAttribute("aria-hidden", "true")
    box.style.width = size + "px"
    box.style.height = size + "px"
    const kind = jadeBrandKind(key, driver, name)
    if (kind === "codex") {
      const svg = svgEl("svg", {viewBox:"100 100 411 411", width:size, height:size, fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_CODEX_PATH, "fill-rule":"evenodd", "clip-rule":"evenodd"}))
      box.append(svg)
    } else if (kind === "antigravity") {
      const baseId = agUid + "_" + (++iconCounter)
      const clipId = baseId + "c"
      const gGreen = baseId + "g"
      const gApex = baseId + "a"
      const gRed = baseId + "r"
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"none", class:"brand-svg"})
      const defs = svgEl("defs")
      const cp = svgEl("clipPath", {id:clipId})
      cp.append(svgEl("path", {d:JADE_AG_ARCH_PATH}))
      defs.append(cp)
      radialGlow(defs, gGreen, "26%", "38%", "44%", [["0%","#34A853","1"],["42%","#34A853","0.92"],["100%","#34A853","0"]])
      radialGlow(defs, gApex, "48%", "8%", "42%", [["0%","#FF981A","1"],["48%","#FBBC05","0.92"],["100%","#FBBC05","0"]])
      radialGlow(defs, gRed, "72%", "30%", "42%", [["0%","#EA4335","1"],["42%","#F05444","0.92"],["100%","#EA4335","0"]])
      svg.append(defs)
      const grp = svgEl("g", {"clip-path":`url(#${clipId})`})
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:"#2F86FF"}))
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${gGreen})`}))
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${gApex})`}))
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${gRed})`}))
      svg.append(grp)
      box.append(svg)
    } else if (kind === "dsh") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size+1, height:size+1, fill:"none", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_DEEPSEEK_PATH, fill:"var(--dsh-icon)"}))
      box.append(svg)
    } else if (kind === "claude") {
      const svg = svgEl("svg", {viewBox:"0 0 256 257", width:size, height:size, fill:"#d97757", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_CLAUDE_PATH}))
      box.append(svg)
    } else if (kind === "opencode") {
      const svg = svgEl("svg", {viewBox:"0 0 32 40", width:Math.max(9, Math.round(size * 0.8)), height:size, fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_OPENCODE_PATHS[0], fill:"var(--opencode-inner)"}))
      svg.append(svgEl("path", {d:JADE_OPENCODE_PATHS[1]}))
      box.append(svg)
    } else if (kind === "grok") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"currentColor", class:"brand-svg"})
      for (const d of JADE_GROK_PATHS) svg.append(svgEl("path", {d}))
      box.append(svg)
    } else if (kind === "cursor") {
      const svg = svgEl("svg", {viewBox:"0 0 466.73 532.09", width:Math.max(10, Math.round(size * 0.92)), height:size, fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_CURSOR_PATH}))
      box.append(svg)
    } else if (kind === "pi") {
      const svg = svgEl("svg", {viewBox:"165.29 165.29 469.43 469.43", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_PI_PATHS[0], "fill-rule":"evenodd"}))
      svg.append(svgEl("path", {d:JADE_PI_PATHS[1]}))
      box.append(svg)
    } else if (kind === "copilot") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"currentColor", class:"brand-svg"})
      for (const d of JADE_COPILOT_PATHS) svg.append(svgEl("path", {d}))
      box.append(svg)
    } else if (kind === "kiro") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"#9046ff", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_KIRO_PATH}))
      box.append(svg)
    } else if (kind === "muse") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"none", stroke:"#0866ff", "stroke-width":"2.1", "stroke-linecap":"round", "stroke-linejoin":"round", class:"brand-svg"})
      svg.append(svgEl("path", {d:JADE_MUSE_PATH}))
      box.append(svg)
    } else if (kind === "workbuddy") {
      const baseId = agUid + "_" + (++iconCounter)
      const clipId = baseId + "wc"
      const bgId = baseId + "wbg"
      const glowId = baseId + "wgl"
      const bodyId = baseId + "wbd"
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:"none", class:"brand-svg"})
      const defs = svgEl("defs")
      const cp = svgEl("clipPath", {id:clipId})
      cp.append(svgEl("path", {d:JADE_WORKBUDDY_BG_PATH}))
      defs.append(cp)
      const bgGrad = svgEl("linearGradient", {id:bgId, gradientUnits:"userSpaceOnUse", x1:"12", y1:"0", x2:"12", y2:"24"})
      bgGrad.append(svgEl("stop", {offset:"0%", "stop-color":"#0ec8a9"}), svgEl("stop", {offset:"100%", "stop-color":"#01c886"}))
      defs.append(bgGrad)
      radialGlow(defs, glowId, "78%", "108%", "52%", [["0%","#ffe355","0.52"],["55%","#ffe355","0.22"],["100%","#ffe355","0"]])
      const bodyGrad = svgEl("linearGradient", {id:bodyId, gradientUnits:"userSpaceOnUse", x1:"10.098", y1:"6.802", x2:"21.325", y2:"26.248"})
      bodyGrad.append(svgEl("stop", {offset:"0%", "stop-color":"#ffffff", "stop-opacity":"0.82"}), svgEl("stop", {offset:"44%", "stop-color":"#ffffff", "stop-opacity":"1"}))
      defs.append(bodyGrad)
      svg.append(defs)
      const grp = svgEl("g", {"clip-path":`url(#${clipId})`})
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${bgId})`}))
      grp.append(svgEl("rect", {x:0, y:0, width:24, height:24, fill:`url(#${glowId})`}))
      grp.append(svgEl("path", {d:JADE_WORKBUDDY_BODY_PATH, fill:`url(#${bodyId})`}))
      grp.append(svgEl("path", {d:JADE_WORKBUDDY_EYES_PATH, fill:"#ffffff"}))
      svg.append(grp)
      box.append(svg)
    } else if (kind === "relay") {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"none", stroke:jadeRelayAccent(name), "stroke-width":"1.9", "stroke-linecap":"round", "stroke-linejoin":"round", class:"brand-svg"})
      for (const d of JADE_RELAY_PATHS) svg.append(svgEl("path", {d}))
      box.append(svg)
    } else if (Object.prototype.hasOwnProperty.call(JADE_BRAND_GLYPHS, kind)) {
      const g = JADE_BRAND_GLYPHS[kind]
      const svg = g.fill
        ? svgEl("svg", {viewBox:"0 0 24 24", width:size, height:size, fill:g.color, class:"brand-svg"})
        : svgEl("svg", {viewBox:"0 0 24 24", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"none", stroke:g.color, "stroke-width":"2", "stroke-linecap":"round", "stroke-linejoin":"round", class:"brand-svg"})
      for (const d of g.paths) svg.append(svgEl("path", {d}))
      box.append(svg)
    } else {
      const svg = svgEl("svg", {viewBox:"0 0 24 24", width:Math.max(10, size-1), height:Math.max(10, size-1), fill:"currentColor", class:"brand-svg"})
      svg.append(svgEl("path", {d:"M12 2.5 14.8 9.2 21.5 12 14.8 14.8 12 21.5 9.2 14.8 2.5 12 9.2 9.2Z"}))
      box.append(svg)
    }
    return box
  }
  return { node, svgEl, svgPaths, radialGlow, jadeIcon, nextId: () => ++iconCounter }
}
