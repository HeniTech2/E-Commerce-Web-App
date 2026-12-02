import prisma from "../prismaClient.js";

const listMessages = async (req, res) => {
  try {
    const messages = await prisma.message.findMany({ orderBy: { createdAt: "desc" } });
    res.json({ success: true, messages, unread: messages.filter((m) => m.status === "unread").length });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const setMessageStatus = async (req, res) => {
  try {
    const { id, status } = req.body;
    if (!["unread", "read", "replied"].includes(status)) return res.json({ success: false, message: "Invalid status" });
    const message = await prisma.message.update({ where: { id }, data: { status } });
    res.json({ success: true, message });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const removeMessage = async (req, res) => {
  try {
    await prisma.message.delete({ where: { id: req.body.id } });
    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export { listMessages, setMessageStatus, removeMessage };