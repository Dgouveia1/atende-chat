import { useState, useEffect } from "react";
import toastError from "../../errors/toastError";
import { supabase } from "../../services/supabaseClient";

const useMessages = ({ fromMe, dateStart, dateEnd }) => {
  const [loading, setLoading] = useState(true);
  const [count, setCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchMessages = async () => {
        try {
          let query = supabase.from("messages").select("id", { count: "exact" });

          if (fromMe !== undefined) {
            query = query.eq("fromMe", fromMe);
          }
          if (dateStart) {
            query = query.gte("createdAt", dateStart);
          }
          if (dateEnd) {
            query = query.lte("createdAt", dateEnd);
          }

          const { error, count } = await query;

          if (error) {
              toastError(error.message);
          } else {
              setCount(count);
          }
        } catch (err) {
          toastError(err);
        } finally {
            setLoading(false);
        }
      };

      fetchMessages();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [fromMe, dateStart, dateEnd]);

  return { count, loading };
};

export default useMessages;
