import { PanelLayout } from "../_components/panel-shell";

export default function Layout({ children }: LayoutProps<"/admin">) {
  return <PanelLayout>{children}</PanelLayout>;
}
