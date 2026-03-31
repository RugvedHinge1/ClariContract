import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { RippleLoader } from "../components/common/RippleLoader";

export function Splash() {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/landing");
    }, 3000);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <div className="mb-8 flex justify-center">
          <RippleLoader />
        </div>

        <h1 className="text-4xl font-bold mb-3 text-foreground">ClariContract</h1>
        <p className="text-xl text-muted-foreground mb-4">Understand before you sign</p>
        <p className="text-sm text-muted-foreground animate-pulse">Initializing...</p>
      </motion.div>
    </div>
  );
}

