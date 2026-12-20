// Preserve the Node request/response contract, including HttpOnly session cookies.
import handler from "../../lib/handler";
export const config = { api: { bodyParser: { sizeLimit: "30kb" } } };
export default handler;
