import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { processGiftCardOrder, type OrderWebhookPayload } from "../services/giftcard.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload, session } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);

  if (!shop) {
    console.log("No shop in webhook payload, skipping");
    return new Response();
  }

  // No stored session for this shop (e.g. fresh host before the merchant has
  // opened the app). Fail so Shopify retries rather than silently dropping
  // the order; the next app open creates the session.
  if (!session) {
    console.error(`No session for ${shop}; returning 503 so Shopify retries`);
    return new Response("No session", { status: 503 });
  }

  try {
    await processGiftCardOrder(shop, payload as OrderWebhookPayload);
  } catch (error) {
    console.error(`Error processing gift card order for ${shop}:`, error);
    // Don't throw - return 200 to acknowledge webhook receipt
    // Shopify will retry if we return error codes
  }

  return new Response();
};
