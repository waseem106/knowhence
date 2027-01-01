import { SignIn } from '@clerk/nextjs'

export default function Page() {
  return(
  <div className='flex flex-1 items-center justify-center w-full p-5'>
    <SignIn />
  </div>
  );
}