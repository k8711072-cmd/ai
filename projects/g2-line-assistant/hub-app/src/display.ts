import {
  CreateStartUpPageContainer,
  TextContainerProperty,
  TextContainerUpgrade,
  type EvenAppBridge,
} from '@evenrealities/even_hub_sdk'

const CONTAINER_ID = 1
const CONTAINER_NAME = 'main'

let lastContent = ''
let timer: number | null = null
let pending = ''

/** Reused from g2-free-translate display pattern (576×288 text plane). */
export async function createMainPage(bridge: EvenAppBridge, content: string): Promise<number> {
  const mainText = new TextContainerProperty({
    xPosition: 0,
    yPosition: 0,
    width: 576,
    height: 288,
    borderWidth: 0,
    borderColor: 5,
    paddingLength: 4,
    containerID: CONTAINER_ID,
    containerName: CONTAINER_NAME,
    content,
    isEventCapture: 1,
  })
  lastContent = content
  return bridge.createStartUpPageContainer(
    new CreateStartUpPageContainer({
      containerTotalNum: 1,
      textObject: [mainText],
    }),
  )
}

export function scheduleCaption(bridge: EvenAppBridge, content: string): void {
  pending = content.slice(0, 480)
  if (timer !== null) return
  timer = window.setTimeout(async () => {
    timer = null
    if (pending === lastContent) return
    lastContent = pending
    await bridge.textContainerUpgrade(
      new TextContainerUpgrade({
        containerID: CONTAINER_ID,
        containerName: CONTAINER_NAME,
        content: pending,
      }),
    )
  }, 120)
}
