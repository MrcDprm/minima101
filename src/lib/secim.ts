// Sahnede seçilen bir parçanın sağdaki kartta görünen bilgisi. Sahne parçanın kimliğini verir,
// bilgi o anki adımın durumundan her çizimde yeniden hesaplanır; böylece adım değişince kart da güncellenir.
export interface SecimBilgisi {
  readonly baslik: string;
  readonly satirlar: readonly string[];
}
