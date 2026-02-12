import { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // Dies ist eine geschützte API-Route
  res.status(200).json({ message: "Du bist authentifiziert!" });
}
