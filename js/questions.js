// 题库：dim = 维度，pole = 同意时倾向的字母
// 维度：EI / SN / TF / JP / AT（身份认同）/ DM（动力来源）
const QUESTIONS = [
  // E / I
  { dim: "EI", pole: "E", text: "在聚会中，我通常会主动认识新朋友。" },
  { dim: "EI", pole: "I", text: "长时间社交之后，我需要独处来恢复精力。" },
  { dim: "SN", pole: "S", text: "我更相信亲眼所见、亲身经历的事实。" },
  { dim: "TF", pole: "T", text: "做决定时，我更看重逻辑和客观分析。" },
  { dim: "JP", pole: "J", text: "我喜欢提前做好计划，并按计划执行。" },
  { dim: "AT", pole: "A", text: "即使遇到挫折，我也相信自己能够应对。" },
  { dim: "DM", pole: "D", text: "我渴望在某个领域做到顶尖，并获得认可。" },

  { dim: "EI", pole: "E", text: "我习惯边说边想，通过交流来理清思路。" },
  { dim: "SN", pole: "N", text: "我经常会想象未来的各种可能性。" },
  { dim: "TF", pole: "F", text: "做决定时，我会优先考虑它对他人感受的影响。" },
  { dim: "JP", pole: "P", text: "我喜欢保持选择的开放性，随机应变。" },
  { dim: "AT", pole: "T", text: "我常常担心自己做得不够好。" },
  { dim: "DM", pole: "M", text: "比起成功，我更在乎做的事情是否有意义。" },

  { dim: "EI", pole: "I", text: "比起一大群人，我更喜欢和一两个知己深聊。" },
  { dim: "SN", pole: "S", text: "做事时，我喜欢有明确的步骤和具体的示例。" },
  { dim: "TF", pole: "T", text: "我认为指出问题比维护气氛更重要。" },
  { dim: "JP", pole: "J", text: "任务没完成时，我很难真正放松下来。" },
  { dim: "AT", pole: "A", text: "别人的评价不太会动摇我对自己的看法。" },
  { dim: "DM", pole: "D", text: "竞争会让我更有动力。" },

  { dim: "EI", pole: "E", text: "周末如果没有安排，我会觉得无聊，想约人出去。" },
  { dim: "SN", pole: "N", text: "我常被抽象的理论、隐喻和象征所吸引。" },
  { dim: "TF", pole: "F", text: "看到别人难过，我很容易被感染。" },
  { dim: "JP", pole: "P", text: "我经常在截止日期前才爆发出最高效率。" },
  { dim: "AT", pole: "T", text: "我的情绪起伏比较明显，容易受外界影响。" },
  { dim: "DM", pole: "M", text: "如果工作违背我的价值观，再高的报酬我也不想做。" },

  { dim: "EI", pole: "I", text: "在开口之前，我通常会先在心里把话想清楚。" },
  { dim: "SN", pole: "S", text: "我很容易注意到环境中细小的变化和细节。" },
  { dim: "TF", pole: "T", text: "朋友向我倾诉时，我的第一反应是帮他分析解决办法。" },
  { dim: "JP", pole: "J", text: "我的房间或桌面通常整洁有序。" },
  { dim: "AT", pole: "A", text: "做完决定后，我很少反复后悔或纠结。" },
  { dim: "DM", pole: "D", text: "我经常给自己设定明确、可量化的目标。" },

  { dim: "EI", pole: "E", text: "我喜欢成为团队讨论中最活跃的那个人。" },
  { dim: "SN", pole: "N", text: "别人常说我的想法很跳跃，或者“脑洞很大”。" },
  { dim: "TF", pole: "F", text: "我很在意团队里每个人是否都被尊重和接纳。" },
  { dim: "JP", pole: "P", text: "出门旅行时，我更喜欢走到哪玩到哪。" },
  { dim: "AT", pole: "T", text: "我经常在脑中反复回放自己说过的话、做过的事。" },
  { dim: "DM", pole: "M", text: "我更享受过程本身，而不是结果带来的回报。" },

  { dim: "EI", pole: "I", text: "电话响起时，我常常更希望对方直接发消息。" },
  { dim: "SN", pole: "S", text: "比起“为什么”，我更关心“具体怎么做”。" },
  { dim: "TF", pole: "T", text: "只要有道理，我能接受直接甚至尖锐的批评。" },
  { dim: "JP", pole: "J", text: "计划被突然打乱会让我感到烦躁。" },

  { dim: "EI", pole: "E", text: "在陌生环境里，我能很快和人熟络起来。" },
  { dim: "SN", pole: "N", text: "读书或看电影时，我更在意字里行间的深层含义。" },
  { dim: "TF", pole: "F", text: "对我来说，“合情”有时比“合理”更重要。" },
  { dim: "JP", pole: "P", text: "规则和流程对我来说常常是一种束缚。" },

  { dim: "EI", pole: "I", text: "我的兴趣爱好大多是可以独自完成的。" },
  { dim: "SN", pole: "S", text: "我更喜欢用经过验证的方法，而不是冒险尝试新路。" },
  { dim: "TF", pole: "T", text: "争论时，我更关注观点本身对不对，而不是谁提出的。" },
  { dim: "JP", pole: "J", text: "我喜欢列清单，并享受划掉已完成事项的感觉。" },

  { dim: "SN", pole: "N", text: "我常常能在事物中看出别人没注意到的模式和联系。" },
  { dim: "TF", pole: "F", text: "我常常依据自己的价值观，而不是数据来做选择。" },
  { dim: "JP", pole: "P", text: "我常常同时开好几个头，但不一定都会做完。" },
];

// 维度元信息
const DIMENSIONS = {
  EI: { left: "E", right: "I", leftName: "外向 Extraversion", rightName: "内向 Introversion", title: "能量来源" },
  SN: { left: "S", right: "N", leftName: "实感 Sensing", rightName: "直觉 iNtuition", title: "信息获取" },
  TF: { left: "T", right: "F", leftName: "思考 Thinking", rightName: "情感 Feeling", title: "决策方式" },
  JP: { left: "J", right: "P", leftName: "判断 Judging", rightName: "感知 Perceiving", title: "生活态度" },
  AT: { left: "A", right: "T", leftName: "自信 Assertive", rightName: "敏感 Turbulent", title: "身份认同" },
  DM: { left: "D", right: "M", leftName: "成就驱动 Drive", rightName: "意义驱动 Meaning", title: "动力来源" },
};
