"use client";
import {
  SignInButton,
  SignUpButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";
import { Library, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import logo from "@/public/logo.png";

const menuOptions = [
  { title: "Home", icon: Search, path: "/" },
  { title: "Library", icon: Library, path: "/library" },
];

function AppSidebar() {
  const path = usePathname();
  const { isLoaded, isSignedIn, user } = useUser();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader className="flex bg-[#eff0eb] p-5">
        <Image src={logo} alt="Perplexity" width={150} height={170} />
      </SidebarHeader>
      <SidebarContent className="bg-[#eff0eb]">
        <SidebarGroup>
          <SidebarMenu>
            {menuOptions.map((menuItem) => (
              <SidebarMenuItem key={menuItem.path}>
                <SidebarMenuButton
                  asChild
                  className={`p-5 hover:bg-transparent hover:font-bold ${
                    path === menuItem.path ? "font-bold" : ""
                  }`}
                >
                  <Link
                    href={menuItem.path}
                    onClick={() => setOpenMobile(false)}
                  >
                    <menuItem.icon className="h-8 w-8" />
                    <span className="text-lg">{menuItem.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="bg-[#eff0eb] p-5">
        {isLoaded && !isSignedIn && (
          <>
            <SignUpButton mode="modal">
              <Button className="w-full rounded-3xl">Sign up</Button>
            </SignUpButton>
            <SignInButton mode="modal">
              <Button variant="outline" className="w-full rounded-3xl">
                Sign in
              </Button>
            </SignInButton>
          </>
        )}
        {isSignedIn && (
          <div className="flex items-center gap-3">
            <UserButton />
            <span className="truncate text-sm">
              {user.fullName ?? user.primaryEmailAddress?.emailAddress}
            </span>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}

export default AppSidebar;
