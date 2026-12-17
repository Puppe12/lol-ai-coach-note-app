import { notifications } from "@mantine/notifications";
import { CheckCircle } from "lucide-react";
/* Helper-function for simplified tosta-calling */
/* TODO: Update colours, icons */
export const notify = {
  success: (message: String, title = "Success!") =>
    notifications.show({
      title,
      message,
      color: "green",
      icon: "",
      autoClose: 5000,
    }),

  error: (message: String, title = "Error occurred") =>
    notifications.show({
      title,
      message,
      color: "red",
      icon: "",
      autoClose: 5000,
    }),

  info: (message: String, title = "Info") =>
    notifications.show({
      title,
      message,
      color: "yellow",
      icon: "",
      autoClose: 5000,
    }),
};
