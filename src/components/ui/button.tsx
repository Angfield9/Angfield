import { cva } from "class-variance-authority";

/** Pill buttons. Use on links as well as buttons: className={buttonVariants({ variant })}. */
export const buttonVariants = cva(
  "inline-flex min-h-12 items-center justify-center rounded-[40px] border px-7 py-4 font-bold transition duration-[280ms] ease-in-out hover:-translate-y-[3px] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0",
  {
    variants: { variant: {
      primary: "border-transparent bg-primary text-white shadow-[0_12px_24px_#214fa52b] hover:shadow-[0_14px_30px_#174ca52b]",
      secondary: "border-line bg-white text-[#111827]",
    } },
    defaultVariants: { variant: "primary" },
  },
);
