import { useState, useEffect } from "react";
import toastError from "../../errors/toastError";
import { supabase } from "../../services/supabaseClient";

const useTickets = ({
  searchParam,
  tags,
  users,
  pageNumber = 1,
  status,
  date,
  updatedAt,
  showAll,
  queueIds,
  withUnreadMessages,
}) => {
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [tickets, setTickets] = useState([]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchTickets = async () => {
        try {
          const limit = 40;
          const from = (pageNumber - 1) * limit;
          const to = from + limit - 1;

          let query = supabase.from("tickets").select("*", { count: "exact" });

          if (status) {
            query = query.eq("status", status);
          }
          if (searchParam) {
            // Assuming searchParam searches the ticket title or contact name
            // This is a simplified search. A real implementation might need RPC or views.
            // For now, let's assume it searches a 'title' column in tickets.
            query = query.ilike("title", `%${searchParam}%`);
          }
          if (queueIds && queueIds.length > 0) {
            query = query.in("queueId", queueIds);
          }
          if (users && users.length > 0) {
            query = query.in("userId", users);
          }
          if (withUnreadMessages) {
            query = query.gt("unreadMessages", 0);
          }

          if (!showAll) {
              const { data: { user } } = await supabase.auth.getUser();
              if (user) {
                  query = query.eq("userId", user.id);
              }
          }

          const { data, error, count } = await query.range(from, to);

          if (error) {
            toastError(error.message);
          } else {
            setTickets(data);
            setHasMore(count > from + data.length);
          }
        } catch (err) {
          toastError(err);
        } finally {
          setLoading(false);
        }
      };
      fetchTickets();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [
    searchParam,
    tags,
    users,
    pageNumber,
    status,
    date,
    updatedAt,
    showAll,
    queueIds,
    withUnreadMessages,
  ]);

  return { tickets, loading, hasMore };
};

export default useTickets;
