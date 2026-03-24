export interface PageAnalysis {
  title: string;
  hasForm: boolean;
  hasLogin: boolean;
  buttonCount: number;
  inputCount: number;
  isProductPage: boolean;
}

export async function analyzePage(page: any): Promise<PageAnalysis> {
  const title = await page.title();

  const inputCount = await page.$$eval("input", (els: any[]) => els.length);
  const buttonCount = await page.$$eval("button", (els: any[]) => els.length);

  const hasForm = inputCount > 0;

  const hasLogin = await page.$$eval("input", (inputs: any[]) =>
    inputs.some(i =>
      (i as HTMLInputElement).type === "password"
    )
  );

  const isProductPage = await page.$$eval("h1", (h1s: any[]) =>
    h1s.length > 0
  );

  return {
    title,
    hasForm,
    hasLogin,
    buttonCount,
    inputCount,
    isProductPage
  };
}
