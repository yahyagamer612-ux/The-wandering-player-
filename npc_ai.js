export function generateNPCReply({ npc, text, cityName, currentJob, onHire }) {
  const msg = text.trim();
  if (msg.includes("وظف") || msg.includes("شغل") || msg.includes("عمل")) {
    onHire(npc.role);
    return `ممتاز! تم توظيفك رسمياً بوظيفة (${npc.role}). افتح الكراج لتنفيذ ورديتك أو سلّم طلبيات لجمع Coins.`;
  }
  if (msg.includes("coin") || msg.includes("فلوس") || msg.includes("ربح")) {
    return `أكمل ورديات عملك (${currentJob}) أو مهمات التوصيل لكسب Coins وشراء سيارات أقوى وأسلحة من اللوبي.`;
  }
  if (msg.includes("مدينة") || msg.includes("مغرب")) {
    return `نحن الآن في ${cityName} بالمغرب. يمكنك التنقل بين عين عودة والرباط والدار البيضاء ومراكش في أي وقت.`;
  }
  return `أهلاً بك! بصفتي ${npc.name} في ${cityName}، يسعدني مساعدتك. اطلب التوظيف إذا أردت عملاً يومياً!`;
}
