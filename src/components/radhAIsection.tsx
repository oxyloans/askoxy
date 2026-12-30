import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Mic,
  Sparkles,
  Linkedin,
  Instagram,
  Facebook,
  Youtube,
} from "lucide-react";
import { SiX } from "react-icons/si";

import AI1 from "../assets/img/AI1.webp";

const RadhAISection: React.FC = () => {
  const navigate = useNavigate();

  const stats = ["100+ LLMs", "1000+ AI Agents", "Voice AI", "24/7 Clone"];

  const socialLinks = [
    {
      name: "LinkedIn",
      url: "https://www.linkedin.com/in/oxyradhakrishna/",
      icon: Linkedin,
    },
    {
      name: "Instagram",
      url: "https://www.instagram.com/tvradhakrishna/",
      icon: Instagram,
    },
    {
      name: "Facebook",
      url: "https://www.facebook.com/thatavarti.venkataradhakrishna/",
      icon: Facebook,
    },
    {
      name: "X",
      url: "https://x.com/RadhakrishnaIND",
      icon: SiX,
    },
    {
      name: "YouTube",
      url: "https://www.youtube.com/@askoxyDOTai",
      icon: Youtube,
    },
  ];

  return (
    <section className="relative overflow-hidden bg-white px-3 py-10 sm:px-6 sm:py-14 md:px-8 lg:px-10 xl:px-12">
      <div className="mx-auto max-w-8xl">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative overflow-hidden rounded-[34px] border border-[#e5e7eb] bg-white p-[1px] shadow-[0_20px_60px_rgba(0,140,186,0.10)]"
        >
          <div className="relative overflow-hidden rounded-[33px] bg-white">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(0,142,196,0.06),transparent_40%),radial-gradient(circle_at_90%_80%,rgba(5,55,118,0.05),transparent_40%)]" />

            <motion.div
              animate={{ y: [0, -18, 0], x: [0, 12, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -left-24 top-16 h-64 w-64 rounded-full bg-[#008ec4]/8 blur-3xl"
            />

            <motion.div
              animate={{ y: [0, 16, 0], x: [0, -10, 0] }}
              transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-[#053776]/6 blur-3xl"
            />

            <div className="relative grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-12 xl:p-14">
              {/* Content */}
              <div className="order-2 text-center lg:order-1 lg:text-left">
                <motion.div
                  initial={{ opacity: 0, scale: 0.92 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1, duration: 0.5 }}
                  className="mx-auto mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#008ec4]/20 bg-[#008ec4]/8 px-4 py-2 text-xs font-bold text-[#0079a3] lg:mx-0"
                >
                  <Sparkles size={15} className="text-[#008ec4]" />
                  CEO AI Clone
                </motion.div>

                <motion.h2
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.18, duration: 0.6 }}
                  className="text-4xl font-black leading-tight tracking-tight text-[#111827] sm:text-5xl lg:text-[62px]"
                >
                  Meet{" "}
                  <span className="bg-gradient-to-r from-[#008ec4] via-[#053776] to-[#0ea5e9] bg-clip-text text-transparent">
                    radhAI
                  </span>
                </motion.h2>

                <motion.p
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.28, duration: 0.6 }}
                  className="mx-auto mt-5 max-w-xl text-base leading-8 text-[#4b5563] sm:text-lg lg:mx-0"
                >
                  The AI Clone of CEO{" "}
                  <span className="font-bold text-[#111827]">
                    Radhakrishna Thatavarti
                  </span>
                  , available 24/7 to guide users across AI, jobs, loans,
                  investments, business growth, and digital execution.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.38, duration: 0.6 }}
                  className="mt-7 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:justify-center lg:justify-start"
                >
                  {stats.map((item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-[#e5e7eb] bg-[#f9fafb] px-4 py-3 text-center text-sm font-bold text-[#111827] shadow-sm"
                    >
                      {item}
                    </div>
                  ))}
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.45, duration: 0.6 }}
                  className="mt-8 flex justify-center lg:justify-start"
                >
                  <motion.button
                    whileHover={{ y: -3, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigate("/radhAI")}
                    className="group relative overflow-hidden rounded-2xl px-7 py-4 font-bold text-white shadow-[0_12px_32px_rgba(0,142,196,0.30)]"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-[#008ec4] via-[#0ea5e9] to-[#053776]" />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-white/5 to-transparent" />
                    <div className="absolute -left-20 top-0 h-full w-16 rotate-12 bg-white/30 blur-md transition-all duration-700 group-hover:left-[120%]" />

                    <span className="relative z-10 flex items-center gap-2">
                      <Mic size={18} />
                      Talk to radhAI
                      <ArrowRight size={18} />
                    </span>
                  </motion.button>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.55, duration: 0.6 }}
                  className="mt-6 flex flex-wrap justify-center gap-3 lg:justify-start"
                >
                  {socialLinks.map(({ name, url, icon: Icon }) => (
                    <motion.a
                      key={name}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={name}
                      whileHover={{ y: -3, scale: 1.08 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f9fafb] text-[#4b5563] shadow-sm transition hover:bg-[#008ec4] hover:text-white hover:border-[#008ec4]"
                    >
                      <Icon size={18} />
                    </motion.a>
                  ))}
                </motion.div>
              </div>

              {/* Image */}
              <div className="order-1 flex items-center justify-center lg:order-2">
                <motion.img
                  src="https://i.ibb.co/0p6XWknc/AI1.png"
                  alt="radhAI"
                  loading="lazy"
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="w-full max-w-[340px] rounded-[32px] object-cover shadow-[0_20px_60px_rgba(0,140,186,0.15)] border border-[#e5e7eb] sm:max-w-[430px] lg:max-w-[520px] xl:max-w-[560px]"
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
export default RadhAISection;